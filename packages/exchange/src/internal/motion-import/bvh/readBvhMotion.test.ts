import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieMotionImport,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestJoints } from "../../../motion/AutoMovieIngestJoints";
import { AutoMovieIngestMotion } from "../../../motion/AutoMovieIngestMotion";
import type { IAutoMovieJointRig } from "../../../motion/IAutoMovieJointRig";
import { createMotionFixture } from "../../test/ingest/createMotionFixture";
import { encodeMotionFixture } from "../../test/ingest/encodeMotionFixture";

const OPTIONS: IAutoMovieMotionImport.IBvh = { metersPerUnit: 1, maxValues: 10_000 };

function read(text: string, options: Partial<IAutoMovieMotionImport.IBvh> = {}): IAutoMovieMotionImport {
  return AutoMovieIngestMotion.readBvh(new TextEncoder().encode(text), { ...OPTIONS, ...options });
}

/** One joint with the given channels and rows. */
function single(channels: string, rows: string[], offset: string = "1 2 3", time: string = "0.04"): string {
  return `HIERARCHY
ROOT Hips
{
  OFFSET ${offset}
  CHANNELS ${channels.split(" ").length} ${channels}
  End Site
  {
    OFFSET 0 1 0
  }
}
MOTION
Frames: ${rows.length}
Frame Time: ${time}
${rows.join("\n")}
`;
}

function track(source: IAutoMovieMotionImport, path: "translation" | "rotation" | "scale"): IAutoMovieTrack {
  return source.takes[0]!.tracks.find(({ channel }): boolean => channel.kind === "node" && channel.path === path)!;
}

describe("readBvhMotion", (): void => {
  test("agrees with the same performance in GLB", (): void => {
    const lines: string[] = [];
    const columns: ((key: number) => number[])[] = [];
    function write(bone: string, depth: string): void {
      const [, parent, offset] = createMotionFixture.BONES.find(([name]): boolean => name === bone)!;
      lines.push(
        `${depth}${parent === null ? "ROOT" : "JOINT"} ${bone}`, `${depth}{`,
        `${depth}  OFFSET ${offset.map((v: number): number => v * 100).join(" ")}`,
        `${depth}  CHANNELS ${parent === null ? "6 Xposition Yposition Zposition" : "3"} Zrotation Xrotation Yrotation`,
      );
      columns.push((key: number): number[] => {
        const turn: (typeof createMotionFixture.TURNS)[string] = createMotionFixture.TURNS[bone];
        return [
          ...(parent === null ? createMotionFixture.HIPS[key]!.map((v: number): number => v * 100) : []),
          ...["z", "x", "y"].map((axis: string): number => (turn?.[0] === axis ? turn[1][key]! : 0)),
        ];
      });
      const children: string[] = createMotionFixture.BONES.filter((row): boolean => row[1] === bone).map(([name]) => name);
      if (children.length === 0) lines.push(`${depth}  End Site`, `${depth}  {`, `${depth}    OFFSET 0 5 0`, `${depth}  }`);
      for (const child of children) write(child, `${depth}  `);
      lines.push(`${depth}}`);
    }
    write("hips", "");
    const rows: string[] = createMotionFixture.TIMES.map((_time: number, key: number): string =>
      columns.flatMap((column): number[] => column(key)).join(" "),
    );
    const bvh: IAutoMovieMotionImport = read(
      `HIERARCHY\n${lines.join("\n")}\nMOTION\nFrames: 3\nFrame Time: 0.5\n${rows.join("\n")}\n`,
      { metersPerUnit: 0.01 },
    );
    const glb: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(encodeMotionFixture(createMotionFixture()));
    const named = ({ nodes }: IAutoMovieMotionImport): ReadonlyMap<string | null, string> => new Map(nodes.map(({ id, name }) => [name, id]));
    const [ids, others] = [named(bvh), named(glb)];
    const trackOf = ({ takes }: IAutoMovieMotionImport, id: string, path: string): IAutoMovieTrack =>
      takes[0]!.tracks.find(({ channel }): boolean => channel.kind === "node" && channel.node === id && channel.path === path)!;
    assert.equal(ids.size, createMotionFixture.BONES.length);
    for (const [bone, parent] of createMotionFixture.BONES)
      for (const path of parent === null ? ["rotation", "translation"] : ["rotation"]) {
        const [own, other] = [trackOf(bvh, ids.get(bone)!, path), trackOf(glb, others.get(bone)!, path)];
        assert.deepEqual(own.times, other.times);
        const width: number = path === "rotation" ? 4 : 3;
        for (const [key] of createMotionFixture.TIMES.entries()) {
          const [a, b] = [own, other].map(({ values }): number[] => values.slice(width * key, width * (key + 1))) as [number[], number[]];
          // A quaternion and its negative are one attitude. FLOAT keys of the GLB are rounded at 2^-24.
          const sign: number = path === "rotation" && a.reduce((sum: number, value: number, i: number): number => sum + value * b[i]!, 0) < 0 ? -1 : 1;
          assert.ok(a.every((value: number, i: number): boolean => nclose(value, sign * b[i]!, 1e-6)), `${bone} ${path} ${key}`);
        }
      }
  });

  test("lets a position channel replace its own offset axis only", (): void => {
    const moved: IAutoMovieMotionImport = read(single("Yposition Xrotation", ["20 0", "30 0"]), { metersPerUnit: 0.5 });
    assert.deepEqual(track(moved, "translation").values, [0.5, 10, 1.5, 0.5, 15, 1.5]);
    assert.deepEqual(moved.nodes[0]!.transform.translation, { x: 0.5, y: 1, z: 1.5 });
  });

  test("composes channels in file order, in any mix, repeated and in any letter case", (): void => {
    const source: IAutoMovieMotionImport = read(
      single("ZROTATION Xposition xrotation Zrotation Xposition", ["30 7 40 -30 9", "0 1 0 0 2"])
        .replace("HIERARCHY", "Hierarchy").replace("End Site", "end site").replace("Frame Time:", "FRAME TIME:"),
    );
    function about(x: number, z: number, degrees: number): IAutoMovieQuaternion {
      return AutoMovieGeometryQuaternion.prepareAxisAngle({ x, y: 0, z })(degrees);
    }
    // Zrotation and xrotation are intrinsic, so later factors multiply on the right.
    const wanted: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(about(0, 1, 30), about(1, 0, 40)), about(0, 1, -30),
    );
    const [x, y, z, w]: number[] = track(source, "rotation").values;
    for (const [actual, value] of [[x, wanted.x], [y, wanted.y], [z, wanted.z], [w, wanted.w]])
      assert.ok(nclose(actual!, value!, 1e-12));
    // The last value of a repeated channel stands.
    assert.deepEqual(track(source, "translation").values, [9, 2, 3, 2, 2, 3]);
  });

  test("keeps fractional frame times exactly", (): void => {
    const rows: string[] = Array.from({ length: 40 }, (): string => "0");
    const { takes }: IAutoMovieMotionImport = read(single("Xrotation", rows, "0 0 0", "0.033366700033366704"));
    assert.deepEqual(takes[0]!.tracks[0]!.times, rows.map((_row, i): number => i * 0.033366700033366704));
  });

  test("turns offsets, positions and rotation axes by the declared basis", (): void => {
    // Z up to Y up: file (x, y, z) is world (x, z, -y).
    const basis: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
    const source: IAutoMovieMotionImport = read(single("Zposition Zrotation", ["5 90", "5 90"]), { basis });
    const at: number[] = track(source, "translation").values;
    for (const [i, value] of [1, 5, -2].entries()) assert.ok(nclose(at[i]!, value, 1e-12));
    const turned: number[] = track(source, "rotation").values;
    for (const [i, value] of [0, Math.SQRT1_2, 0, Math.SQRT1_2].entries()) assert.ok(nclose(turned[i]!, value, 1e-12));
  });

  test("reads joints and sites that follow an end site", (): void => {
    const source: IAutoMovieMotionImport = read(`HIERARCHY
ROOT Hips
{
  OFFSET 0 0 0
  CHANNELS 1 Xrotation
  End Site
  {
    OFFSET 0 1 0
  }
  JOINT Spine
  {
    OFFSET 0 1 0
    CHANNELS 1 Xrotation
    End Site
    {
      OFFSET 0 1 0
    }
    End Site
    {
      OFFSET 1 0 0
    }
  }
}
MOTION
Frames: 2
Frame Time: 0.1
1 2
3 4`);
    assert.deepEqual(source.nodes.map(({ name, parent }): [string | null, string | null] => [name, parent]), [["Hips", null], ["Spine", "node_0"]]);
    assert.equal(source.takes[0]!.tracks.length, 2);
  });

  test("reads a rider and a horse as two figures of one clock", (): void => {
    const source: IAutoMovieMotionImport = read(`HIERARCHY
ROOT Rider
{
  OFFSET 0 2 0
  CHANNELS 1 Yposition
  JOINT Head
  {
    OFFSET 0 1 0
    CHANNELS 1 Yposition
  }
}
ROOT Withers
{
  OFFSET 0 1 0
  CHANNELS 1 Yposition
}
MOTION
Frames: 2
Frame Time: 0.1
1 2 3
4 5 6`);
    assert.deepEqual(source.nodes.map(({ name, parent }): [string | null, string | null] => [name, parent]), [["Rider", null], ["Head", "node_0"], ["Withers", null]]);
    assert.deepEqual(source.takes[0]!.tracks.map(({ values }): number[] => [values[1]!, values[4]!]), [[1, 4], [2, 5], [3, 6]]);
  });

  test("reads nine channels as three tracks, a missing scale axis as one", (): void => {
    const source: IAutoMovieMotionImport = read(
      single("Xposition Yposition Zposition Zrotation Xrotation Yrotation Zrotation Xscale Zscale", ["1 2 3 0 0 0 0 2 0.5"]),
    );
    assert.equal(source.takes[0]!.tracks.length, 3);
    assert.deepEqual(track(source, "scale").values, [2, 1, 0.5]);
  });

  test("normalizes a basis that was typed with few digits", (): void => {
    const source: IAutoMovieMotionImport = read(single("Zposition", ["5"]), { basis: { x: -0.707, y: 0, z: 0, w: 0.707 } });
    const at: number[] = track(source, "translation").values;
    for (const [i, value] of [1, 5, -2].entries()) assert.ok(nclose(at[i]!, value, 1e-12));
  });

  test("declares nothing, and a name that two joints share proposes no joint", (): void => {
    const { nodes, declared }: IAutoMovieMotionImport = read(`HIERARCHY
ROOT Hips
{
  OFFSET 0 0 0
  CHANNELS 1 Xrotation
  JOINT Spine
  {
    OFFSET 0 1 0
    CHANNELS 1 Xrotation
  }
  JOINT Spine
  {
    OFFSET 0 2 0
    CHANNELS 1 Xrotation
  }
}
MOTION
Frames: 1
Frame Time: 0.1
0 0 0`);
    assert.deepEqual(declared, { pairs: [], channels: [], gaze: null });
    const callerRig: IAutoMovieJointRig<"hips" | "spine"> = {
      parents: { hips: null, spine: "hips" },
      main: new Set<"hips" | "spine">(["hips", "spine"]),
      namings: [
        {
          name: "caller",
          jointOf: (name: string): "hips" | "spine" | undefined =>
            name === "Hips" ? "hips" : name === "Spine" ? "spine" : undefined,
        },
      ],
    };
    assert.deepEqual(AutoMovieIngestJoints.propose(nodes, callerRig), [{ node: "node_0", joint: "hips" }]);
  });

  test("tells what it cannot use and reads the rest", (): void => {
    const good: string = single("Xrotation", ["1", "2"]);
    const cases: readonly [name: string, text: string, findings: RegExp[], times: number[] | null][] = [
      ["no clock", single("Xrotation", ["1", "2"], "0 0 0", "0"), [/^Frame Time: 0 gives no clock\. The file gives its joints without a clip\.$/u], null],
      ["overflowing clock", single("Xrotation", ["1", "2", "3"], "0 0 0", "1e308"), [/^Frame Time: 1e\+308 seconds for row 2 exceed any clock\. Only the whole rows before it were read\.$/u], [0, 1e308]],
      ["only an unknown channel", single("Xshear", ["1"]), [/^Hips\.CHANNELS\[0\]: .*"Xshear"/u, /^MOTION: No whole row/u], null],
      ["a value too many", single("Xrotation", ["1 2"]), [/^MOTION: More data/u], [0]],
      ["a missing row", good.replace("\n2\n", "\n"), [/^character \d+: The file ends here/u], [0]],
      ["a value that is no number", good.replace("\n2\n", "\nnan\n"), [/^character \d+: "nan" is no number/u], [0]],
      ["an unreadable count of rows", good.replace("Frames: 2", "Frames: many"), [/^character \d+: "many" is no number/u], [0, 0.04]],
      ["no row", single("Xrotation", []), [/^Frames: 0 /u, /^MOTION: No whole row/u], null],
    ];
    for (const [name, text, findings, times] of cases) {
      const { nodes, takes, reading }: IAutoMovieMotionImport = read(text);
      assert.equal(nodes.length, 1, name);
      assert.deepEqual(takes[0]?.tracks[0]!.times ?? null, times, name);
      assert.equal(reading.findings.length, findings.length, name);
      for (const [place, { path, reason }] of reading.findings.entries())
        assert.match(`${path}: ${reason}`, findings[place]!, name);
    }
  });

  test("keeps the column of a channel it does not know", (): void => {
    const [x, , , w]: number[] = track(read(single("Xshear Xrotation", ["9 90"])), "rotation").values;
    assert.ok(nclose(x!, Math.SQRT1_2, 1e-12) && nclose(w!, Math.SQRT1_2, 1e-12));
  });

  test("keeps the file's axes under a basis that names no rotation", (): void => {
    const source: IAutoMovieMotionImport = read(single("Zposition", ["5"]), { basis: { x: 0, y: 0, z: 0, w: 0 } });
    assert.deepEqual(track(source, "translation").values, [1, 2, 5]);
    assert.deepEqual(source.reading.findings.map(({ path }): string => path), ["options.basis"]);
  });

  test("tells once that a scale is skewed by the basis", (): void => {
    const basis: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);
    const source: IAutoMovieMotionImport = read(single("Yscale", ["1", "2", "2"]), { basis });
    // 2 cos^2 + sin^2 along Y and 2 sin^2 + cos^2 along Z.
    for (const [place, value] of [1, 1, 1, 1, 1.75, 1.25, 1, 1.75, 1.25].entries())
      assert.ok(nclose(track(source, "scale").values[place]!, value, 1e-12));
    assert.deepEqual(source.reading.findings.map(({ path }): string => path), ["Hips row 1"]);
  });

  test("reads the names of a file that is no UTF-8 as Windows-1252", (): void => {
    const text: string = single("Xrotation", ["1"]).replace("Hips", "H\u00fcfte");
    const { nodes, reading }: IAutoMovieMotionImport = AutoMovieIngestMotion.readBvh(
      Uint8Array.from(text, (letter: string): number => letter.charCodeAt(0)), OPTIONS,
    );
    assert.equal(nodes[0]!.name, "H\u00fcfte");
    assert.deepEqual(reading.findings.map(({ path }): string => path), ["text"]);
  });

  test("retains complete rows and nodes on exceeded maxValues and refuses missing units or unreadable hierarchies", (): void => {
    const good: string = single("Xrotation", ["1", "2"]);
    // maxValues=5 fits 1 complete Xrotation row (1 time + 4 quaternion values) and stops before row 2.
    const oneRow: IAutoMovieMotionImport = read(good, { maxValues: 5 });
    assert.equal(oneRow.nodes.length, 1);
    assert.equal(oneRow.takes.length, 1);
    assert.deepEqual(oneRow.takes[0]!.tracks[0]!.times, [0]);
    assert.equal(oneRow.reading.findings.length, 1);
    assert.match(oneRow.reading.findings[0]!.reason, /exceed maxValues \(5\)/u);
    // maxValues=4 fits 0 rows, retains decoded nodes alone, and reports the limit.
    const zeroRows: IAutoMovieMotionImport = read(good, { maxValues: 4 });
    assert.equal(zeroRows.nodes.length, 1);
    assert.deepEqual(zeroRows.takes, []);
    assert.ok(zeroRows.reading.findings.some(({ reason }) => /exceed maxValues \(4\)/u.test(reason)));
    for (const metersPerUnit of [0, -1, Number.NaN, Number.POSITIVE_INFINITY])
      assert.throws((): unknown => read(good, { metersPerUnit }), /metersPerUnit must be positive/u);
    // Reject scaled point overflow before basis rotation so opposite infinities cannot cancel into NaN.
    const rotateZ90: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    assert.throws(
      (): unknown => read(single("Xposition", ["0"], "1e308 1e308 0"), { metersPerUnit: 10, basis: rotateZ90 }),
      /exceeds the metre range/u,
    );
    assert.throws((): unknown => read(good, { maxValues: 0 }), /BVH maxValues/u);
    assert.throws((): unknown => read(good.replace("OFFSET", "ORIGIN")), /BVH needs OFFSET here/u);
    for (const count of ["1000000000", "-1", "1.5"])
      assert.throws((): unknown => read(good.replace("CHANNELS 1", `CHANNELS ${count}`)), /Hips\.CHANNELS: The file does not hold/u);
    assert.throws((): unknown => read(good.replace("MOTION", "NOTION")), /needs ROOT or MOTION instead of "NOTION"/u);
  });
});

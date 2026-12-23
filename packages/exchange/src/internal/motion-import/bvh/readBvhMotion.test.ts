import { AutoMovieGeometryQuaternion as Quaternion } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionImport,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestMotion } from "../../../motion/AutoMovieIngestMotion";
import {
  MOTION_FIXTURE_BONES,
  MOTION_FIXTURE_HIPS,
  MOTION_FIXTURE_TIMES,
  MOTION_FIXTURE_TURNS,
  createMotionFixture,
} from "../../test/ingest/createMotionFixture";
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
    function write(bone: AutoMovieHumanoidBone, depth: string): void {
      const [, parent, offset] = MOTION_FIXTURE_BONES.find(([name]): boolean => name === bone)!;
      lines.push(
        `${depth}${parent === null ? "ROOT" : "JOINT"} ${bone}`, `${depth}{`,
        `${depth}  OFFSET ${offset.map((v: number): number => v * 100).join(" ")}`,
        `${depth}  CHANNELS ${parent === null ? "6 Xposition Yposition Zposition" : "3"} Zrotation Xrotation Yrotation`,
      );
      columns.push((key: number): number[] => {
        const turn: (typeof MOTION_FIXTURE_TURNS)[AutoMovieHumanoidBone] = MOTION_FIXTURE_TURNS[bone];
        return [
          ...(parent === null ? MOTION_FIXTURE_HIPS[key]!.map((v: number): number => v * 100) : []),
          ...["z", "x", "y"].map((axis: string): number => (turn?.[0] === axis ? turn[1][key]! : 0)),
        ];
      });
      const children: AutoMovieHumanoidBone[] = MOTION_FIXTURE_BONES.filter((row): boolean => row[1] === bone).map(([name]) => name);
      if (children.length === 0) lines.push(`${depth}  End Site`, `${depth}  {`, `${depth}    OFFSET 0 5 0`, `${depth}  }`);
      for (const child of children) write(child, `${depth}  `);
      lines.push(`${depth}}`);
    }
    write("hips", "");
    const rows: string[] = MOTION_FIXTURE_TIMES.map((_time: number, key: number): string =>
      columns.flatMap((column): number[] => column(key)).join(" "),
    );
    const bvh: IAutoMovieMotionImport = read(
      `HIERARCHY\n${lines.join("\n")}\nMOTION\nFrames: 3\nFrame Time: 0.5\n${rows.join("\n")}\n`,
      { metersPerUnit: 0.01 },
    );
    const glb: IAutoMovieMotionImport = AutoMovieIngestMotion.readGltf(encodeMotionFixture(createMotionFixture()));
    const [a, b]: IAutoMovieMotionImport.IPrepared[] = [bvh, glb].map((source) =>
      AutoMovieIngestMotion.prepare({ source, take: "clip_0", mapping: source.mapping, skeleton: "s", motionId: "m" }),
    );
    for (const time of MOTION_FIXTURE_TIMES) {
      const [pose, other] = [a!, b!].map(
        ({ motion }) => motion.keyframes.find((keyframe): boolean => keyframe.time === time)!.pose,
      ) as [IAutoMoviePose, IAutoMoviePose];
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(nclose(pose.root!.translation[axis], other.root!.translation[axis], 1e-6));
      assert.equal(pose.joints.length, MOTION_FIXTURE_BONES.length);
      for (const [index, joint] of pose.joints.entries())
        for (const angle of ["flexion", "abduction", "twist"] as const)
          // FLOAT keys of the GLB resolve about 1e-5 degrees.
          assert.ok(nclose(joint[angle] ?? 0, other.joints[index]![angle] ?? 0, 1e-4), `${joint.bone} ${angle}`);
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
      return Quaternion.prepareAxisAngle({ x, y: 0, z })(degrees);
    }
    // Zrotation and xrotation are intrinsic, so later factors multiply on the right.
    const wanted: IAutoMovieQuaternion = Quaternion.multiply(
      Quaternion.multiply(about(0, 1, 30), about(1, 0, 40)), about(0, 1, -30),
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
    const basis: IAutoMovieQuaternion = Quaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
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

  test("proposes no bone for a name two joints share", (): void => {
    const { mapping }: IAutoMovieMotionImport = read(`HIERARCHY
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
    assert.deepEqual(mapping, [{ node: "node_0", bone: "hips" }]);
  });

  test("refuses missing units, clocks, channels and mismatched rows", (): void => {
    const good: string = single("Xrotation", ["1", "2"]);
    for (const metersPerUnit of [0, -1])
      assert.throws((): unknown => read(good, { metersPerUnit }), /metersPerUnit must be finite and positive/u);
    assert.throws((): unknown => read(good, { basis: { x: 0, y: 0, z: 0, w: 0 } }), /BVH basis has the length 0/u);
    assert.throws((): unknown => read(good, { maxValues: 4 }), /exceed maxValues/u);
    assert.throws((): unknown => read(single("Xrotation", ["1", "2"], "0 0 0", "0")), /Frame Time must give an increasing/u);
    assert.throws((): unknown => read(single("Xshear", ["1"])), /Unsupported BVH channel Xshear on Hips/u);
    assert.throws((): unknown => read(single("Xrotation", ["1 2"])), /data follows the declared motion rows/u);
    assert.throws((): unknown => read(good.replace("\n2\n", "\n")), /Unexpected end of BVH/u);
    assert.throws((): unknown => read(good.replace("OFFSET", "ORIGIN")), /BVH expected OFFSET/u);
    for (const count of ["1000000000", "-1", "1.5"])
      assert.throws((): unknown => read(good.replace("CHANNELS 1", `CHANNELS ${count}`)), /Invalid BVH channel count for Hips/u);
    assert.throws((): unknown => read(good.replace("MOTION", "NOTION")), /expected ROOT or MOTION instead of NOTION/u);
  });
});

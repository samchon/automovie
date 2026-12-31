import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryCordCourseOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieModelPlace,
  IAutoMovieModelYieldCord,
  IAutoMoviePhysicalShape,
  IAutoMovieRigLooseCord,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import { modelRig } from "./modelRig";
import { partCords } from "./partCords";

const cordCourse = AutoMovieGeometryCordCourseOperations.cordCourse;
const cordWay = AutoMovieGeometryCordCourseOperations.cordWay;

const upright = { x: 0, y: 0, z: 0, w: 1 };
const still = { position: { x: 0, y: 0, z: 0 }, rotation: upright };
const frame = (x: number, y: number, z: number) => ({ translation: { x, y, z }, rotation: upright, scale: { x: 1, y: 1, z: 1 } });

/** A round bar between two places. */
function bar(id: string, from: IAutoMovieVector3, to: IAutoMovieVector3, radius: number): IAutoMoviePhysicalShape {
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const length: number = AutoMovieGeometryVector3.length(along);
  const { x, y, z } = AutoMovieGeometryVector3.scale(along, 1 / length);
  // The least turn from +Y, about y × along.
  const size: number = Math.sqrt(2 * (1 + y));
  return {
    kind: "capsule", id, material: "hemp", radius, halfLength: length / 2,
    transform: {
      position: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(from, to), 0.5),
      rotation: y < -0.999 ? { x: 1, y: 0, z: 0, w: 0 } : { x: z / size, y: 0, z: -x / size, w: size / 2 },
    },
  };
}

const contact = (id: string, x: number, y: number): IAutoMovieModelPlace => ({
  id, extent: null, surface: { type: "point" }, frame: frame(x, y, 0),
});

const give: IAutoMovieModelYieldCord = {
  type: "cord", held: ["knot"], carries: ["bob"], ends: "round",
  matter: { stretch: 8000, bend: 1e-4, twist: 1e-4, damping: 0.1, source: "test" },
};

/** A rope of two bars, 1 m down and 0.5 m aside, that hangs from a hook and has a weight at its free end. */
const line: IModelSource = modelSource({
  affordances: [contact("knot", 0, 2), contact("mark", 0.02, 1.5)],
  contacts: [
    { id: "knot", part: "hook", point: { x: 0, y: 2, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    { id: "mark", part: "#0", point: { x: 0, y: 1.5, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
  ],
  features: [
    { partId: "#0", source: { path: ["rope"], feature: 0 }, cells: [], frame: frame(0, 1.5, 0) },
    { partId: "#1", source: { path: ["rope"], feature: 1 }, cells: [], frame: frame(0.25, 1, 0) },
    { partId: "bob", source: { path: ["bob"] }, cells: [], frame: frame(0.5, 0.9, 0) },
  ],
  fixedParts: ["hook", "#0", "#1", "bob"],
  masses: { "hook": 1, "#0": 0.2, "#1": 0.1, "bob": 0.3 },
  solids: {
    "#0": [bar("#0", { x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 0 }, 0.01)],
    "#1": [bar("#1", { x: 0, y: 1, z: 0 }, { x: 0.5, y: 1, z: 0 }, 0.01)],
    "bob": [{ kind: "box", id: "bob", material: "lead", halfExtents: { x: 0.03, y: 0.05, z: 0.02 }, transform: { position: { x: 0.5, y: 0.9, z: 0 }, rotation: upright } }],
  },
  yields: { "#1": give, "#0": give },
});

function read(source: IModelSource): { readonly rig: IMadeRig; readonly cord: IAutoMovieRigLooseCord } {
  const { value: rig } = modelRig(source);
  const [cord] = rig.loose ?? [];
  assert.ok(cord?.type === "cord" && rig.loose!.length === 1);
  return { rig, cord };
}

const pointsOf = ({ rest }: IAutoMovieRigLooseCord): readonly IAutoMovieVector3[] =>
  Array.from({ length: rest.length / 3 }, (_, index) => ({ x: rest[3 * index]!, y: rest[3 * index + 1]!, z: rest[3 * index + 2]! }));

describe("A long limp part of a model", (): void => {
  test("locates excessive in-plane stiffness and retains the strip as a round cord", (): void => {
    const result = modelRig(modelSource({
      fixedParts: ["strip"],
      masses: { strip: 0.5 },
      solids: { strip: [{
        kind: "box", id: "strip", material: "metal", transform: still,
        halfExtents: { x: 0.02, y: 1, z: 0.001 },
      }] },
      yields: { strip: { type: "cord", held: [], matter: { ...give.matter, bend: Number.MAX_VALUE } } },
    }));
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["yields", "strip"]]]);
    const [cord] = result.value.loose!;
    assert.ok(cord?.type === "cord");
    assert.equal(cord.flat, undefined);
    assert.ok(nclose(Math.PI * cord.radius * cord.radius, 0.04 * 0.002, 1e-12));
  });

  test("keeps a part rigid when its deviation needs an unrepresentable point count", (): void => {
    const dense = { ...give, deviation: 1e-50 };
    const result = modelRig({ ...line, yields: { "#1": dense, "#0": dense } });
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["yields", "#0"]]]);
    assert.equal(result.value.loose, undefined);
    assert.ok(result.value.links.some(({ solids }) => solids.some(({ id }) => id === "#0")));
  });

  test("keeps the part rigid and locates invalid bending before subdivision", (): void => {
    const bad = { ...give, matter: { ...give.matter, bend: -1 } };
    const result = modelRig({ ...line, yields: { "#1": bad, "#0": bad } });
    assert.equal(result.success, false);
    assert.deepEqual(result.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
      ["range", ["yields", "#0"], -1],
    ]);
    assert.equal(result.value.loose, undefined);
    assert.ok(result.value.links.some(({ solids }) => solids.some(({ id }) => id === "#0")));
  });

  test("is one cord along all of its bars, held where its site lies and free at the other end", (): void => {
    const { cord } = read(line);
    assert.deepEqual([cord.id, cord.parts, cord.closed], ["rope", ["#0", "#1"], false]);
    const points = pointsOf(cord);
    const [first, last] = [points[0]!, points[points.length - 1]!];
    assert.ok(AutoMovieGeometryVector3.distance(first, { x: 0, y: 2, z: 0 }) < 1e-9);
    assert.ok(AutoMovieGeometryVector3.distance(last, { x: 0.5, y: 1, z: 0 }) < 1e-9);
    assert.deepEqual(cord.fixed.map(({ link, points: own }) => [link, [...own]]), [["root", [0]]]);
    // The rope alone is 0.3 kg. The weight counts where it hangs.
    const whole: number = points.slice(1).reduce((sum, point, index) => sum + AutoMovieGeometryVector3.distance(points[index]!, point), 0);
    assert.ok(nclose(whole * cord.density, 0.3, 1e-9));
    assert.equal(cord.ends, "round");
    assert.ok(nclose(cord.radius, 0.01, 1e-9));
  });

  test("carries what lies on it and every site that does not hold it", (): void => {
    const { rig, cord } = read(line);
    const points = pointsOf(cord);
    const mean = (own: readonly { readonly index: number; readonly weight: number }[]): IAutoMovieVector3 =>
      own.reduce((sum, { index, weight }) => AutoMovieGeometryVector3.addScaled(sum, points[index]!, weight), { x: 0, y: 0, z: 0 });
    const [bob, ...others] = cord.carries!;
    assert.deepEqual([bob!.part, bob!.mass, bob!.bends, others], ["bob", 0.3, undefined, []]);
    assert.ok(nclose(bob!.reach!, 0.02, 1e-9));
    // Without a solid it bends with the rope, and the rope has its weight.
    const { cord: printed } = read({ ...line, solids: { "#0": line.solids["#0"]!, "#1": line.solids["#1"]! } });
    assert.deepEqual([printed.carries![0]!.mass, printed.carries![0]!.reach, printed.carries![0]!.bends], [undefined, undefined, true]);
    assert.ok(nclose(printed.density / cord.density, 2, 1e-9));
    assert.deepEqual(printed.rest, cord.rest);
    assert.ok(AutoMovieGeometryVector3.distance(mean(cord.carries![0]!.points), { x: 0.5, y: 1, z: 0 }) < 1e-9);
    const [knot, mark] = ["knot", "mark"].map((id) => rig.sites!.find((site) => site.id === id)!.on);
    assert.equal(knot!.type, "link");
    assert.ok(mark!.type === "loose" && mark!.id === "rope");
    assert.ok(AutoMovieGeometryVector3.distance(mean(mark!.points), { x: 0, y: 1.5, z: 0 }) < 1e-9);
  });

  test("lies loose where nothing holds it, and is a ring where its bars close", (): void => {
    const corners: readonly IAutoMovieVector3[] = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, z]) => ({ x: x!, y: 0, z: z! }));
    const names: readonly string[] = corners.map((_, index) => `#${index}`);
    const loop: IAutoMovieModelYieldCord = { type: "cord", held: [], matter: give.matter };
    const { cord } = read(modelSource({
      features: names.map((partId, feature) => ({ partId, source: { path: ["loop"], feature }, cells: [], frame: frame(0, 0, 0) })),
      fixedParts: names,
      masses: Object.fromEntries(names.map((name) => [name, 0.1])),
      solids: Object.fromEntries(names.map((name, index) => [name, [bar(name, corners[index]!, corners[(index + 1) % 4]!, 0.01)]])),
      yields: Object.fromEntries(names.map((name) => [name, loop])),
    }));
    assert.deepEqual([cord.closed, cord.fixed], [true, []]);
    assert.equal(new Set(pointsOf(cord).map((point) => JSON.stringify(point))).size, cord.rest.length / 3);
  });

  test("stays rigid with a warning where its solids follow no line or it has no mass", (): void => {
    for (const given of [
      { solids: { "#0": [{ kind: "sphere", id: "#0", material: "hemp", radius: 0.1, transform: still }] } },
      { masses: { hook: 1 } },
    ] as const) {
      const { value, warnings } = modelRig({ ...line, ...given });
      assert.equal(value.loose, undefined);
      assert.ok(warnings!.some((finding) => finding.value === "rope"));
    }
  });

  test("finds the site of each hold and the cord of each site without a walk over the others", (): void => {
    for (const [holds, count] of [[64, 100], [128, 200]] as const) {
      const height = (index: number): number => (index + 0.5) / count;
      const names: readonly string[] = Array.from({ length: count }, (_, index) => `s${index}`);
      // The last sites hold it, so a search from the first one on would pass all others.
      const held: readonly string[] = names.slice(count - holds);
      const source: IModelSource = modelSource({
        contacts: names.map((id, index) => ({
          id, part: index < count - holds ? "rope" : "hook",
          point: { x: 0, y: height(index), z: 0 }, normal: { x: 1, y: 0, z: 0 },
        })),
        fixedParts: ["hook", "rope"],
        masses: { hook: 1, rope: 0.3 },
        solids: { rope: [bar("rope", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, 0.001)] },
        yields: { rope: { type: "cord", held, matter: give.matter } },
      });
      let ids: number = 0;
      let frames: number = 0;
      const siteAt = (id: string, y: number): IAutoMovieRigSite => ({
        get id(): string { ++ids; return id; },
        on: { type: "link", id: "root", frame: { position: { x: 0, y, z: 0 }, rotation: upright } },
        surface: { type: "point" },
      });
      const tree: IModelTree = {
        root: "root", joints: [],
        frames: new (class extends Map<string, IAutoMovieRigidTransform> {
          public override get(id: string): IAutoMovieRigidTransform | undefined { ++frames; return super.get(id); }
        })([["root", still]]),
      };
      const sites: readonly IAutoMovieRigSite[] = [
        ...names.map((id, index) => siteAt(id, height(index))),
        // Of two sites with one id the first holds.
        siteAt(held[0]!, 0),
      ];
      const bound: number = 8 * sites.length + holds;
      for (const id of held) assert.ok(sites.find((site) => site.id === id));
      assert.ok(ids > bound, "the bound must refuse a search for each hold");
      ids = 0;
      const made = partCords(source, tree, sites, new Set(names), []);
      assert.ok(ids <= bound, `${ids} ids of ${sites.length} sites and ${holds} holds`);
      assert.ok(frames <= 4, `${frames} frames of one link`);

      const [cord] = made.loose;
      assert.ok(cord !== undefined);
      const points = pointsOf(cord);
      assert.deepEqual(cord.fixed.map(({ link }) => link), ["root"]);
      const fixed: readonly number[] = [...cord.fixed[0]!.points];
      assert.equal(fixed.length, holds);
      fixed.forEach((point, index) => assert.ok(nclose(points[point]!.y, height(count - holds + index), 1e-9)));
      made.sites.slice(0, count).forEach(({ on }, index) => {
        if (index >= count - holds) return assert.equal(on.type, "link");
        assert.ok(on.type === "loose" && on.id === "rope");
        assert.ok(nclose(on.points.reduce((sum, { index: at, weight }) => sum + weight * points[at]!.y, 0), height(index), 1e-9));
      });
    }
  });

  test("lets a site on a part of two cords follow the first one that it does not hold", (): void => {
    const rope = (x: number, held: readonly string[]) => ({
      solid: bar(`rope${x}`, { x, y: 0, z: 0 }, { x, y: 1, z: 0 }, 0.01),
      give: { type: "cord", held, carries: ["bead"], matter: give.matter } satisfies IAutoMovieModelYieldCord,
    });
    const [one, two] = [rope(0, ["first"]), rope(1, [])];
    const made = partCords(
      modelSource({
        contacts: ["first", "free"].map((id) => ({ id, part: "bead", point: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 1, z: 0 } })),
        features: [{ partId: "bead", source: { path: ["bead"] }, cells: [], frame: frame(0.5, 0.5, 0) }],
        fixedParts: ["rope0", "rope1", "bead"],
        masses: { rope0: 0.1, rope1: 0.1, bead: 0.1 },
        solids: { rope0: [one.solid], rope1: [two.solid] },
        yields: { rope0: one.give, rope1: two.give },
      }),
      { root: "root", joints: [], frames: new Map([["root", still]]) },
      ["first", "free"].map((id): IAutoMovieRigSite => ({
        id, on: { type: "link", id: "root", frame: { position: { x: 0, y: 1, z: 0 }, rotation: upright } }, surface: { type: "point" },
      })),
      new Set(["root", "first", "free"]),
      [],
    );
    assert.deepEqual([...made.parts], ["rope0", "bead", "rope1"]);
    assert.deepEqual(made.sites.map(({ on }) => [on.type, on.type === "loose" ? on.id : null]), [["loose", "rope1"], ["loose", "rope0"]]);
  });

  test("reports conflicting cord anchors on distinct links snapping to the same point (#7950) and resolves free cords in O(1) per site (#7981)", (): void => {
    // 1. Conflicting anchors on distinct links (linkA vs linkB) snapping to the same cord point.
    const report: import("./IRigFinding").IRigFinding[] = [];
    const madeConflict = partCords(
      modelSource({
        contacts: [
          { id: "a", part: "linkA", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
          { id: "b", part: "linkB", point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        ],
        fixedParts: ["linkA", "linkB", "rope"],
        masses: { linkA: 1, linkB: 1, rope: 0.2 },
        solids: { rope: [bar("rope", { x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, 0.01)] },
        yields: { rope: { type: "cord", held: ["a", "b"], matter: { ...give.matter, bend: 1 } } },
      }),
      {
        root: "linkA",
        joints: [],
        frames: new Map([["linkA", still], ["linkB", still]]),
      },
      [
        { id: "a", on: { type: "link", id: "linkA", frame: still }, surface: { type: "point" } },
        { id: "b", on: { type: "link", id: "linkB", frame: still }, surface: { type: "point" } },
      ],
      new Set(["linkA", "linkB", "a", "b"]),
      report,
    );
    assert.equal(madeConflict.loose.length, 1);
    assert.ok(
      report.some((finding) => finding.reason.includes('"linkB"') && finding.reason.includes('"linkA"')),
      `expected conflicting-anchor loss finding naming both links, got ${JSON.stringify(report)}`,
    );

    // 2. O(1) carrier lookup across multiple cords on one carried part with held and unheld sites.
    const cordCount = 8;
    const siteCount = 32;
    const ropeIds = Array.from({ length: cordCount }, (_, i) => `rope${i}`);
    const siteIds = Array.from({ length: siteCount }, (_, i) => `site${i}`);
    const yields: Record<string, IAutoMovieModelYieldCord> = {};
    const solids: Record<string, readonly IAutoMoviePhysicalShape[]> = {};
    const masses: Record<string, number> = { bead: 0.1 };
    for (let i = 0; i < cordCount; ++i) {
      const id = ropeIds[i]!;
      masses[id] = 0.1;
      solids[id] = [bar(id, { x: i, y: 0, z: 0 }, { x: i, y: 1, z: 0 }, 0.01)];
      // First cord holds site0..site3; second cord holds site0..site1; third cord holds none.
      yields[id] = {
        type: "cord",
        held: i === 0 ? siteIds.slice(0, 4) : i === 1 ? siteIds.slice(0, 2) : [],
        carries: ["bead"],
        matter: give.matter,
      };
    }
    const multi = partCords(
      modelSource({
        contacts: siteIds.map((id) => ({ id, part: "bead", point: { x: 0, y: 0.5, z: 0 }, normal: { x: 0, y: 1, z: 0 } })),
        features: [{ partId: "bead", source: { path: ["bead"] }, cells: [], frame: frame(0, 0.5, 0) }],
        fixedParts: [...ropeIds, "bead"],
        masses,
        solids,
        yields,
      }),
      { root: "root", joints: [], frames: new Map([["root", still]]) },
      siteIds.map((id): IAutoMovieRigSite => ({
        id,
        on: { type: "link", id: "root", frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: upright } },
        surface: { type: "point" },
      })),
      new Set(["root", ...siteIds]),
      [],
    );
    assert.equal(multi.sites[0]!.on.type === "loose" ? multi.sites[0]!.on.id : null, "rope2");
    assert.equal(multi.sites[2]!.on.type === "loose" ? multi.sites[2]!.on.id : null, "rope1");
    assert.equal(multi.sites[4]!.on.type === "loose" ? multi.sites[4]!.on.id : null, "rope0");
    assert.equal(multi.sites[siteCount - 1]!.on.type === "loose" ? multi.sites[siteCount - 1]!.on.id : null, "rope0");
  });
});

describe("The centreline of a long part", (): void => {
  test("goes through the faces that the sectors of a ring share", (): void => {
    const count: number = 12;
    const ring = (index: number): readonly IAutoMovieVector3[] => {
      const angle: number = (2 * Math.PI * (index % count)) / count;
      return [[0.9, 0], [1, 0.1], [1.1, 0], [1, -0.1]].map(([far, y]) => ({ x: far! * AutoMovieGeometryMath.cos(angle), y: y!, z: far! * AutoMovieGeometryMath.sin(angle) }));
    };
    const sector = (index: number): IAutoMoviePhysicalShape => ({
      kind: "hull", id: `${index}`, material: "hemp", transform: still,
      points: [...ring(index), ...ring(index + 1)],
    });
    const whole = cordCourse(Array.from({ length: count }, (_, index) => sector(index)))!;
    assert.deepEqual([whole.closed, whole.corners.length], [true, count]);
    assert.ok(whole.corners.every(({ x, y, z }) => nclose(AutoMovieGeometryMath.hypot(x, z), 1, 1e-9) && Math.abs(y) < 1e-9));
    assert.ok(nclose(whole.radius, 0.1, 1e-9));
    const part = cordCourse([sector(0), sector(1), sector(2)])!;
    assert.deepEqual([part.closed, part.corners.length], [false, 4]);
    // The bend of a regular polygon is that of the circle inside of it.
    assert.ok(nclose(cordWay(whole).bend, 1 / AutoMovieGeometryMath.cos(Math.PI / count), 1e-9));
  });

  test("has the flat side of each bar of a band that is mitred at its turns", (): void => {
    const [width, thickness] = [0.04, 0.002];
    // The band runs 1 m along x and 1 m down. Its width lies along z.
    const middles: readonly IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: -1, z: 0 }];
    const leans: readonly IAutoMovieVector3[] = [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }];
    const face = (index: number): readonly IAutoMovieVector3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([side, off]) =>
      AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.addScaled(middles[index]!, leans[index]!, (off! * thickness) / 2),
        { x: 0, y: 0, z: (side! * width) / 2 },
      ));
    const course = cordCourse([0, 1].map((index): IAutoMoviePhysicalShape => ({
      kind: "hull", id: `${index}`, material: "hemp", transform: still, points: [...face(index), ...face(index + 1)],
    })))!;
    course.corners.forEach((corner, index) => assert.ok(AutoMovieGeometryVector3.distance(corner, middles[index]!) < 1e-9));
    const [first, second] = course.flat!;
    assert.ok(Math.abs(first!.out.y) > 1 - 1e-9 && Math.abs(second!.out.x) > 1 - 1e-9);
    // The second moment of a rectangle grows with the cube of the side that lies in the bend.
    for (const { stiffer } of course.flat!) assert.ok(nclose(stiffer, (width / thickness) * (width / thickness), 1e-3));
    for (const side of course.flat!) assert.ok(nclose(side.thickness, thickness, 1e-9));
    assert.ok(nclose(Math.PI * course.radius * course.radius, width * thickness, 1e-9));
  });

  test("is read by the way along it, there and back", (): void => {
    const way = cordWay({ closed: false, corners: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 2, y: 1, z: 0 }] });
    assert.equal(way.length, 3);
    assert.deepEqual([0, 1.9, 2.1].map(way.side), [0, 0, 1]);
    for (const at of [0, 0.5, 2, 2.4, 3]) assert.ok(nclose(way.nearest(way.at(at)), at, 1e-9));
  });
});

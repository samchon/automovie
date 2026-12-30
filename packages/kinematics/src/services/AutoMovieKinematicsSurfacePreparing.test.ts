import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { meetRound } from "../internal/surface-touch/meetRound";
import { pairSurfaces } from "../internal/surface-touch/pairSurfaces";
import { prepareTouchSide } from "../internal/surface-touch/prepareTouchSide";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsSurfacePreparing } from "./AutoMovieKinematicsSurfacePreparing";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("The solids of a rig that its reader holds", (): void => {
  const RADIUS: number = 0.5;
  const rigs: readonly IAutoMovieResolvedRig[] = (["cylinder", "sphere"] as const).map((kind) =>
    acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: drawWheel({ kind, radius: RADIUS }) })));
  const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const treadOf = (body: number): IAutoMovieResolvedFrameFixed => {
    const { rig, sites } = rigs[body]!;
    const { on } = rig.sites![0]!;
    assert.ok(on.type === "link");
    return { type: "fixed", body, link: sites[0]!.link, site: 0, transform: on.frame };
  };

  test("two surfaces that touch take the held solids, and are read as without them", (): void => {
    const held = rigs.map((rig) => {
      const gaps: AutoMovieKinematicsSurfacePreparing.IGaps = AutoMovieKinematicsSurfacePreparing.gaps(rig);
      return { rig, fixed: false, gaps: () => gaps };
    });
    const touchOf = (bodies: Parameters<typeof pairSurfaces>[0]["bodies"]) => {
      const pair = pairSurfaces({ bodies }, treadOf(0), treadOf(1));
      assert.ok(pair.type === "round" && pair.touch !== null);
      return { over: pair.over, touch: pair.touch };
    };
    const own = touchOf(held);
    const other = touchOf(rigs.map((rig) => ({ rig, fixed: false })));
    assert.equal(own.touch.under.body, held[0]!.gaps().get("tyre"));
    assert.equal(own.touch.over.body, held[1]!.gaps().get("tyre"));
    for (const height of [2 * RADIUS, 3 * RADIUS, 1.5 * RADIUS, 2 * RADIUS]) {
      const at: IAutoMovieRigidTransform = { ...still, position: { x: 0.1, y: height, z: 0.05 } };
      assert.deepEqual(meetRound(own.touch, own.over, at), meetRound(other.touch, other.over, at));
    }
  });

  test("a line that is laid onto a body is met by the held solids as without them", (): void => {
    let asked: number = 0;
    const lines: readonly AutoMovieKinematicsSurfacePreparing.ILine[] = AutoMovieKinematicsSurfacePreparing.lines(rigs[1]!);
    const frame: IAutoMovieResolvedFrame = {
      type: "derived", rule: { type: "projected", from: { type: "world" }, onto: ["ball"] },
      of: [{ type: "fixed", body: -1, link: -1, site: -1, transform: { ...still, position: { x: 0.1, y: 2, z: 0 } } }],
      bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1,
    };
    const place = (body: AutoMovieKinematicsFrameReading.IBody): readonly AutoMovieKinematicsFrameReading.IPlaced[] =>
      acceptStaged(AutoMovieKinematicsFrameReading.place({
        bodies: [body], relations: [], loose: [], frames: [frame], bases: null, kept: [], tolerance: 1e-3,
        links: [acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
          rig: body.rig, want: {}, pose: { body: 0, root: still, values: Float64Array.of(0), velocity: null, rates: null },
        }))],
      }));
    const placed = place({ rig: rigs[1]!, lines: () => {
      ++asked;
      return lines;
    } });
    assert.equal(asked, 1);
    assert.ok(Math.abs(placed[0]!.at.position.y - Math.sqrt(RADIUS ** 2 - 0.1 ** 2)) < 1e-9);
    assert.deepEqual(placed, place({ rig: rigs[1]! }));
  });

  test("lines and gaps match uncached preparation on unrelated box and capsule rigs across scales and orientations", (): void => {
    const tilted = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0.25, y: 0.6, z: -0.2 });
    for (const scale of [0.05, 20]) {
      const boxRig: IAutoMovieRig = {
        type: "rig",
        id: `box-deck-${scale}`,
        materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "deck",
          mass: null,
          solids: [{
            id: "slab",
            kind: "box",
            material: "wood",
            halfExtents: { x: 4 * scale, y: 0.5 * scale, z: 3 * scale },
            transform: still,
          }],
        }],
        sites: [{
          id: "top",
          on: { type: "link", id: "deck", frame: still },
          surface: { type: "solid", solid: "slab" },
        }],
      };
      const capsuleRig: IAutoMovieRig = {
        type: "rig",
        id: `capsule-roller-${scale}`,
        materials: [{ id: "rubber", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "drum",
          mass: null,
          solids: [{
            id: "body",
            kind: "capsule",
            material: "rubber",
            radius: 0.4 * scale,
            halfLength: 0.6 * scale,
            transform: still,
          }],
        }],
        sites: [{
          id: "skin",
          on: { type: "link", id: "drum", frame: still },
          surface: { type: "solid", solid: "body" },
        }],
      };
      const resolvedBox = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: boxRig }));
      const resolvedCap = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: capsuleRig }));

      const boxLines = AutoMovieKinematicsSurfacePreparing.lines(resolvedBox);
      const boxGaps = AutoMovieKinematicsSurfacePreparing.gaps(resolvedBox);
      const capGaps = AutoMovieKinematicsSurfacePreparing.gaps(resolvedCap);
      assert.equal(boxLines.length, 1);
      assert.ok(boxGaps.has("slab"));
      assert.ok(capGaps.has("body"));

      // Projected frame onto rotated box deck matches cached ISurfaces.lines vs uncached.
      const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: tilted };
      const swept = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
        rig: resolvedBox,
        want: {},
        pose: { body: 0, root, values: new Float64Array(0), velocity: null, rates: null },
      }));
      const rayFrame: IAutoMovieResolvedFrame = {
        type: "derived",
        rule: { type: "projected", from: { type: "world" }, onto: ["deck"] },
        of: [{ type: "fixed", body: -1, link: -1, site: -1, transform: { position: { x: 0.2 * scale, y: 5 * scale, z: -0.1 * scale }, rotation: still.rotation } }],
        bodies: Int32Array.of(0),
        statements: new Int32Array(),
        moment: -1,
      };
      const runPlace = (body: AutoMovieKinematicsFrameReading.IBody) =>
        acceptStaged(AutoMovieKinematicsFrameReading.place({
          bodies: [body], relations: [], loose: [], frames: [rayFrame], links: [swept], bases: null, kept: [], tolerance: 1e-4 * scale,
        }));
      assert.deepEqual(runPlace({ rig: resolvedBox, lines: () => boxLines }), runPlace({ rig: resolvedBox }));

      // Pair touch on rotated capsule over box matches cached ISurfaces.gaps vs uncached.
      const aFrame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 0, link: 0, site: 0, transform: still };
      const bFrame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 1, link: 0, site: 0, transform: still };
      const cachedPair = pairSurfaces({ bodies: [{ rig: resolvedBox, fixed: false, gaps: () => boxGaps }, { rig: resolvedCap, fixed: false, gaps: () => capGaps }] }, aFrame, bFrame);
      const plainPair = pairSurfaces({ bodies: [{ rig: resolvedBox, fixed: false }, { rig: resolvedCap, fixed: false }] }, aFrame, bFrame);
      assert.ok(cachedPair.type === "round" && cachedPair.touch !== null);
      assert.ok(plainPair.type === "round" && plainPair.touch !== null);
      const pose: IAutoMovieRigidTransform = { position: { x: 0.1 * scale, y: 1.5 * scale, z: 0.05 * scale }, rotation: tilted };
      assert.deepEqual(meetRound(cachedPair.touch, cachedPair.over, pose), meetRound(plainPair.touch, plainPair.over, pose));
    }
  });

  test("rig admission reports degenerate open mesh, flat hull, and degenerate terrain before SurfacePreparing runs", (): void => {
    const materials = [{ id: "mat", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }] as const;
    const degenerateOpenMesh: IAutoMovieRig = {
      type: "rig",
      id: "degenerate-open-mesh",
      materials: [...materials],
      links: [{
        id: "base",
        mass: null,
        solids: [{
          id: "collinear",
          kind: "mesh",
          material: "mat",
          closed: false,
          positions: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0),
          indices: Uint32Array.of(0, 1, 2),
          transform: still,
        }],
      }],
      sites: [{
        id: "top",
        on: { type: "link", id: "base", frame: still },
        surface: { type: "solid", solid: "collinear" },
      }],
    };
    const flatHull: IAutoMovieRig = {
      type: "rig",
      id: "flat-hull",
      materials: [...materials],
      links: [{
        id: "base",
        mass: null,
        solids: [{
          id: "planar",
          kind: "hull",
          material: "mat",
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 1, y: 0, z: 0 },
            { x: 0, y: 0, z: 1 },
            { x: 1, y: 0, z: 1 },
          ],
          transform: still,
        }],
      }],
    };
    const degenerateTerrain: IAutoMovieRig = {
      type: "rig",
      id: "degenerate-terrain",
      materials: [...materials],
      links: [{
        id: "ground",
        mass: null,
        solids: [{
          id: "flat-line",
          kind: "terrain",
          material: "mat",
          ground: {
            kind: "ground",
            spaceId: "space",
            surfaceId: "ground",
            key: "flat-line",
            boundary: [
              { x: 0, z: 0 },
              { x: 1, z: 0 },
              { x: 2, z: 0 },
            ],
            holes: [],
            rule: { kind: "constant", value: 0 },
          },
        }],
      }],
      sites: [{
        id: "top",
        on: { type: "link", id: "ground", frame: still },
        surface: { type: "solid", solid: "flat-line" },
      }],
    };
    for (const rig of [degenerateOpenMesh, flatHull, degenerateTerrain]) {
      const admitted = AutoMovieKinematicsRigAdmission.admit({ rig });
      assert.equal(admitted.success, false, `${rig.id}: admission must report solid fault`);
      assert.ok(admitted.errors.length > 0, `${rig.id}: expected at least one admission error`);
      assert.ok(admitted.value !== null, `${rig.id}: mended rig should remain playable without bad solid`);
      assert.equal(admitted.value.rig.links[0]!.solids.length, 0, `${rig.id}: bad solid must be removed on admission`);
      assert.equal(AutoMovieKinematicsSurfacePreparing.lines(admitted.value).length, 0);
      assert.equal(AutoMovieKinematicsSurfacePreparing.gaps(admitted.value).size, 0);
    }
  });

  test("point, patch and line link sites stay out of IGaps and match uncached meetRound", (): void => {
    const surfaceRig: IAutoMovieRig = {
      type: "rig",
      id: "link-sites",
      materials: [{ id: "skin", friction: 0.7, restitution: 0, compliance: 0, damping: 0 }],
      links: [{ id: "hand", mass: null, solids: [] }],
      sites: [
        {
          id: "tip",
          on: { type: "link", id: "hand", frame: { ...still, position: { x: 0.02, y: -0.01, z: 0 } } },
          surface: { type: "point" },
        },
        {
          id: "sole",
          on: { type: "link", id: "hand", frame: still },
          surface: {
            type: "patch",
            outline: [
              { x: -0.05, z: -0.1 },
              { x: 0.05, z: -0.1 },
              { x: 0.05, z: 0.1 },
              { x: -0.05, z: 0.1 },
            ],
          },
        },
        {
          id: "wire",
          on: { type: "link", id: "hand", frame: still },
          surface: {
            type: "line",
            points: [{ x: -0.1, y: 0, z: 0 }, { x: 0.1, y: 0, z: 0 }],
            closed: false,
            radius: 0.01,
          },
        },
      ],
    };
    const resolved = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: surfaceRig }));
    const siteGaps = AutoMovieKinematicsSurfacePreparing.gaps(resolved);
    const wheelGaps = AutoMovieKinematicsSurfacePreparing.gaps(rigs[1]!);

    const tilted = AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0.2, y: -0.35, z: 0.15 });
    const pose: IAutoMovieRigidTransform = { position: { x: 0.05, y: 0.52, z: -0.03 }, rotation: tilted };
    assert.equal(siteGaps.size, 0, "non-solid sites do not pollute IGaps solid keys");
    for (const [siteIndex, label] of [[0, "point"], [1, "patch"], [2, "line"]] as const) {
      const on = resolved.rig.sites![siteIndex]!.on;
      assert.ok(on.type === "link");
      const siteFrame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 1, link: 0, site: siteIndex, transform: on.frame };
      const wheelFrame: IAutoMovieResolvedFrameFixed = { ...treadOf(1), body: 0 };
      const heldPair = pairSurfaces(
        { bodies: [{ rig: rigs[1]!, fixed: true, gaps: () => wheelGaps }, { rig: resolved, fixed: false, gaps: () => siteGaps }] },
        wheelFrame,
        siteFrame,
      );
      const plainPair = pairSurfaces(
        { bodies: [{ rig: rigs[1]!, fixed: true }, { rig: resolved, fixed: false }] },
        wheelFrame,
        siteFrame,
      );
      assert.equal(heldPair.type, "round", `${label}: expected round pair`);
      assert.equal(plainPair.type, "round", `${label}: expected plain round pair`);
      if (heldPair.touch !== null && plainPair.touch !== null) {
        assert.equal(heldPair.touch.under.body, wheelGaps.get("tyre"), `${label}: solid side reuses held IGaps body`);
        assert.deepEqual(meetRound(heldPair.touch, heldPair.over, pose), meetRound(plainPair.touch, plainPair.over, pose));
      }
    }
  });

  test("terrain solid site keeps world-frame touch side (at === null) when served from gaps", (): void => {
    const terrainRig: IAutoMovieRig = {
      type: "rig",
      id: "terrain-held",
      materials: [{ id: "soil", friction: 0.7, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "ground",
        mass: null,
        solids: [{
          id: "slope",
          kind: "terrain",
          material: "soil",
          ground: {
            kind: "ground",
            spaceId: "space",
            surfaceId: "ground",
            key: "slope",
            boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
            holes: [],
            rule: { kind: "constant", value: 0 },
          },
        }],
      }],
      sites: [{
        id: "top",
        on: { type: "link", id: "ground", frame: still },
        surface: { type: "solid", solid: "slope" },
      }],
    };
    const resolved = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: terrainRig }));
    const gaps = AutoMovieKinematicsSurfacePreparing.gaps(resolved);
    const frame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 0, link: 0, site: 0, transform: { ...still, position: { x: 0, y: 1, z: 0 } } };
    const cached = prepareTouchSide({ rig: resolved, gaps: () => gaps }, frame);
    const plain = prepareTouchSide({ rig: resolved }, frame);
    assert.ok(cached !== null && plain !== null);
    assert.equal(cached.at, null);
    assert.equal(plain.at, null);
    assert.equal(cached.body, gaps.get("slope"));
  });

  test("multiple solid sites on the same solid prepare that solid once", (): void => {
    const makeRig = (siteCount: number, onRead: () => void): IAutoMovieRig => ({
      type: "rig",
      id: `shared-solid-${siteCount}`,
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
      links: [{
        id: "base",
        mass: null,
        solids: [{
          id: "block",
          kind: "box",
          material: "steel",
          get halfExtents() {
            onRead();
            return { x: 1, y: 0.5, z: 1 };
          },
          transform: still,
        }],
      }],
      sites: Array.from({ length: siteCount }, (_, i) => ({
        id: `face-${i}`,
        on: { type: "link" as const, id: "base", frame: still },
        surface: { type: "solid" as const, solid: "block" },
      })),
    });
    const measure = (siteCount: number) => {
      let reads = 0;
      const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: makeRig(siteCount, () => {}),
      }));
      const watchedSolid = admitted.rig.links[0]!.solids[0]!;
      assert.equal(watchedSolid.kind, "box");
      const watched: IAutoMovieResolvedRig = {
        ...admitted,
        rig: {
          ...admitted.rig,
          links: [{
            ...admitted.rig.links[0]!,
            solids: [{
              ...watchedSolid,
              get halfExtents() {
                ++reads;
                return watchedSolid.halfExtents;
              },
            }],
          }],
        },
      };
      const gaps = AutoMovieKinematicsSurfacePreparing.gaps(watched);
      return { gaps, reads };
    };
    const one = measure(1);
    const four = measure(4);
    const restored = measure(1);
    assert.ok(one.reads > 0);
    assert.equal(four.reads, one.reads);
    assert.equal(restored.reads, one.reads);
    assert.equal(one.gaps.size, 1);
    assert.equal(four.gaps.size, 1);
    assert.deepEqual(four.gaps.get("block"), one.gaps.get("block"));
    assert.deepEqual(restored.gaps.get("block"), one.gaps.get("block"));
  });

  test("lines skips empty-solid rigs and ISurfaces thunks prepare once across repeated queries", (): void => {
    const emptyRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: { type: "rig", id: "empty-solids", links: [{ id: "root", mass: null, solids: [] }] },
    }));
    assert.deepEqual(AutoMovieKinematicsSurfacePreparing.lines(emptyRig), []);

    let gapBuilds = 0;
    let lineBuilds = 0;
    let cachedGaps: AutoMovieKinematicsSurfacePreparing.IGaps | undefined;
    let cachedLines: readonly AutoMovieKinematicsSurfacePreparing.ILine[] | undefined;
    const surfaces: AutoMovieKinematicsSurfacePreparing.ISurfaces = {
      gaps: () => (cachedGaps ??= (++gapBuilds, AutoMovieKinematicsSurfacePreparing.gaps(rigs[1]!))),
      lines: () => (cachedLines ??= (++lineBuilds, AutoMovieKinematicsSurfacePreparing.lines(rigs[1]!))),
    };
    const firstTouch = prepareTouchSide({ rig: rigs[1]!, gaps: surfaces.gaps }, treadOf(1));
    const secondTouch = prepareTouchSide({ rig: rigs[1]!, gaps: surfaces.gaps }, treadOf(1));
    assert.equal(gapBuilds, 1);
    assert.equal(lineBuilds, 0);
    assert.equal(firstTouch?.body, secondTouch?.body);

    const frame: IAutoMovieResolvedFrame = {
      type: "derived", rule: { type: "projected", from: { type: "world" }, onto: ["ball"] },
      of: [{ type: "fixed", body: -1, link: -1, site: -1, transform: { ...still, position: { x: 0.1, y: 2, z: 0 } } }],
      bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1,
    };
    const links = [acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig: rigs[1]!, want: {}, pose: { body: 0, root: still, values: Float64Array.of(0), velocity: null, rates: null },
    }))];
    const cast = () => acceptStaged(AutoMovieKinematicsFrameReading.place({
      bodies: [{ rig: rigs[1]!, lines: surfaces.lines }], relations: [], loose: [], frames: [frame], bases: null, kept: [], tolerance: 1e-3, links,
    }));
    const firstCast = cast();
    const secondCast = cast();
    assert.equal(lineBuilds, 1);
    assert.deepEqual(secondCast, firstCast);
  });
});

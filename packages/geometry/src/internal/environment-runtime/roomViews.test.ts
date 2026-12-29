import type {
  IAutoMovieEnvironmentRoomViews,
  IAutoMovieModel,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { box as tessellateBox } from "../primitive-meshing/box";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { roomViews } from "./roomViews";

type Building = Extract<IEnvironmentInput["source"]["entries"][number]["content"], { type: "building" }>;

const LIMITS: IAutoMovieEnvironmentRoomViews.ILimits = {
  spacing: 0.5,
  reach: { minimum: 0.3, maximum: 8 },
  incidence: (75 * Math.PI) / 180,
  field: (35 * Math.PI) / 180,
  clearance: 0.25,
  candidates: 48,
};
const ROOM = "yard/house/low/loft";

/** A corner room of 0.2 m walls, whose clear plan is an L of 0.1 m less on each side. */
function corner(openings: Building["levels"][number]["openings"] = []): IEnvironmentState {
  const vertices = [[0, 0], [6, 0], [6, 3], [3, 3], [3, 6], [0, 6]].map(([x, z]) => ({ x: x!, z: z! }));
  return environmentLayout({ scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
    { type: "place", id: "house", place: {}, content: { type: "building", wallThickness: 0.2, slabThickness: 0.1,
      finish: { color: "#ffffff" }, levels: [{ id: "low", height: 3, rooms: [
        { id: "loft", outline: { type: "polygon", vertices } }], openings }] } }] } },
  digestTestContent, (fault) => assert.fail(fault));
}
const refuse = (fault: EnvironmentFault): never => assert.fail(fault);
/** 2.8 m wide wings along both axes. */
const inside = ({ x, z }: IAutoMovieVector3): boolean =>
  x > 0.1 && z > 0.1 && ((x < 5.9 && z < 2.9) || (x < 2.9 && z < 5.9));

describe("roomViews", () => {
  it("keeps room view eyes inside a rolled cabin", () => {
    for (const roll of [0, 30, 90]) {
      const frame = { position: { x: 1, y: 3, z: -2 }, rotation: prepareAxisAngle({ x: 0, y: 0, z: 1 })(roll) };
      const local = preparePoint(inverse(frame));
      const state = environmentLayout({ scope: [], models: { next: new Map() },
        source: { type: "environment", id: "yard", frame, entries: [
          { type: "place", id: "house", place: {}, content: { type: "building", wallThickness: 0.2,
            slabThickness: 0.1, finish: { color: "#ffffff" }, levels: [{ id: "low", height: 3,
              rooms: [{ id: "loft", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }] }] } },
        ] } }, digestTestContent, refuse);
      const stands = (eye: IAutoMovieVector3): boolean => {
        const { x, y, z } = local(eye);
        return x > 1 && x < 5 && y > 0.5 && y < 2.5 && z > 1 && z < 3;
      };
      for (const limits of [LIMITS, { ...LIMITS, stands }]) {
        const { views } = roomViews(state, ROOM, limits, refuse);
        assert.ok(views.length > 0, String(roll));
        for (const { position } of views) {
          const { x, y, z } = local(position);
          assert.ok(x > 0.1 && x < 5.9 && y > 0 && y < 3 && z > 0.1 && z < 3.9);
          if (limits.stands) assert.ok(stands(position));
        }
      }
    }
  });

  it("reads both wings of a corner room from eyes that stand in it", () => {
    const { views, area, read, unread } = roomViews(corner(), ROOM, LIMITS, refuse);
    // Floor and ceiling of 5.8 by 2.8 and 2.8 by 3 m, and 23.2 m of wall 3 m high.
    assert.ok(Math.abs(area - (2 * (5.8 * 2.8 + 2.8 * 3) + 23.2 * 3)) < 1e-9);
    assert.deepEqual(unread, []);
    assert.equal(read, area);
    assert.ok(views.length > 0);
    for (const { position } of views) assert.ok(inside(position) && position.y > 0 && position.y < 3);
  });

  it("asks for no view of a door's opening and lets no eye stand beyond it", () => {
    const whole = roomViews(corner(), ROOM, LIMITS, refuse);
    const open = roomViews(corner([{ id: "door", kind: "passage", fill: { type: "void", width: 1, height: 2 },
      wall: { from: "loft", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } } }]), ROOM, LIMITS, refuse);
    assert.ok(Math.abs(whole.area - open.area - 2) < 1e-9);
    for (const { position } of open.views) assert.ok(inside(position));
  });

  it("keeps the eyes where the caller lets a viewer stand", () => {
    const stands = (eye: IAutoMovieVector3): boolean => eye.y > 1 && eye.y < 2;
    const { views } = roomViews(corner(), ROOM, { ...LIMITS, stands }, refuse);
    assert.ok(views.length > 0);
    for (const { position } of views) assert.ok(stands(position));
  });

  it("names the limit that is outside its range", () => {
    assert.throws(() => roomViews(corner(), ROOM, { ...LIMITS, spacing: 0 }, refuse),
      (error: unknown) => error instanceof AggregateError && error.errors[0].segments[0] === "spacing");
  });

  it("owes no view to a space without faces", () => {
    assert.deepEqual(roomViews({ ...corner(), rooms: [] }, "yard/lawn", LIMITS, refuse), { views: [], area: 0, read: 0, unread: [] });
  });

  it("looks into a region with an open side", () => {
    const state: IEnvironmentState = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "camp",
          entries: [
            {
              type: "place",
              id: "tent",
              place: {},
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 3, depth: 2 },
                  height: 2.4,
                  wall: { color: "#ddccaa", material: "fabric" },
                  floor: { color: "#887766", material: "earth" },
                  ceiling: { color: "#ddccaa", material: "fabric" },
                },
                sides: [{ id: "front-flap", edgeIndex: 0, openWidth: 2.2 }],
              },
            },
          ],
        },
      },
      digestTestContent,
      refuse,
    );
    const region = state.regions?.find((r) => r.spaceId === "camp/tent");
    assert.ok(region);
    assert.equal(region!.openSides.length, 1);
    assert.ok(Math.abs(region!.openSides[0]!.width - 2.2) < 1e-9);

    // No wall is fabricated across the 2.2 m open side: interior area is floor (6) + ceiling (6) + back (7.2) + 2 sides (9.6) + 2 jambs (0.8 * 2.4 = 1.92).
    const result = roomViews(state, "camp/tent", LIMITS, refuse);
    const expectedArea: number = 6 + 6 + 3 * 2.4 + 2 * 2 * 2.4 + 0.8 * 2.4;
    assert.ok(Math.abs(result.area - expectedArea) < 1e-9);
    assert.equal(result.read, result.area);
    assert.deepEqual(result.unread, []);
    assert.ok(result.views.length > 0);
  });

  it("keeps eyes outside closed solids across flush props, rotated boxes, concave meshes, open screens, and instances", () => {
    const boxDist = (b: IAutoMovieWorldBounds, p: IAutoMovieVector3): number =>
      hypotBinary64(
        hypotBinary64(
          Math.max(b.min.x - p.x, 0, p.x - b.max.x),
          Math.max(b.min.y - p.y, 0, p.y - b.max.y),
        ),
        Math.max(b.min.z - p.z, 0, p.z - b.max.z),
      );

    const makeBoxModel = (id: string, width: number, height: number, depth: number): IAutoMovieModel => ({
      id,
      name: null,
      origin: "generated",
      body: null,
      materials: [],
      asset: null,
      parts: [{
        id: "body",
        name: null,
        attachedBone: null,
        transform: null,
        geometry: { type: "primitive", shape: { type: "box", width, height, depth } },
        material: "default",
      }],
    });

    const addDrawingPlacement = (
      base: IEnvironmentState,
      id: string,
      frame: ReturnType<typeof environmentFrame>,
      bounds: IAutoMovieWorldBounds,
      model: IAutoMovieModel,
    ): IEnvironmentState => ({
      ...base,
      layout: {
        ...base.layout,
        placements: [
          ...base.layout.placements,
          { id, entryId: id, path: [id], iterations: [], frame, model: null, bounds, anchored: true, anchoredParts: [] },
        ],
      },
      drawings: [...base.drawings, { placement: id, model }],
    });

    // 1. Original #8836 regression: 1.2 x 2.0 x 0.6 solid box flush in bedroom +x -z corner
    //    (bedroom x: 5..9, z: 0..4, wallThickness: 0.15 -> min (7.725, 0, 0.075) max (8.925, 2, 0.675)).
    //    Every interior point of the box has distance up to 0.3 m > 0.25 clearance to faces, yet
    //    roomViews MUST keep every chosen eye strictly outside the solid, preserve total room area,
    //    reduce read area, and report unread faces on >= 2 walls behind the solid!
    const bedroomState = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "set",
          entries: [{
            type: "place",
            id: "house",
            place: {},
            content: {
              type: "building",
              wallThickness: 0.15,
              slabThickness: 0.18,
              finish: { color: "#c1b7a5" },
              levels: [{
                id: "ground",
                height: 2.8,
                rooms: [
                  { id: "living", outline: { type: "rectangle", x: 0, z: 0, width: 5, depth: 4 } },
                  { id: "bedroom", outline: { type: "rectangle", x: 5, z: 0, width: 4, depth: 4 } },
                ],
              }],
            },
          }],
        },
      },
      digestTestContent,
      refuse,
    );
    const wardrobeBounds: IAutoMovieWorldBounds = {
      min: { x: 7.725, y: 0, z: 0.075 },
      max: { x: 8.925, y: 2.0, z: 0.675 },
    };
    const withWardrobe = addDrawingPlacement(
      bedroomState,
      "set/wardrobe",
      environmentFrame({ x: 8.325, y: 1.0, z: 0.375 }),
      wardrobeBounds,
      makeBoxModel("wardrobe", 1.2, 2.0, 0.6),
    );
    const bareBed = roomViews(bedroomState, "set/house/ground/bedroom", LIMITS, refuse);
    const occBed = roomViews(withWardrobe, "set/house/ground/bedroom", LIMITS, refuse);
    assert.ok(occBed.views.length > 0);
    for (const { position } of occBed.views) {
      assert.ok(boxDist(wardrobeBounds, position) > 0, `eye inside wardrobe: ${JSON.stringify(position)}`);
    }
    assert.equal(occBed.area, bareBed.area);
    assert.ok(occBed.read < bareBed.read);
    const hiddenFaces = new Set(
      occBed.unread
        .filter(({ point }) => boxDist(wardrobeBounds, point) < LIMITS.spacing)
        .map(({ face }) => face),
    );
    assert.ok(hiddenFaces.size >= 2);

    // 2. Zero-clearance boundary (clearance = 0): no eye inside or on the wardrobe surface.
    const zeroClear = roomViews(withWardrobe, "set/house/ground/bedroom", { ...LIMITS, clearance: 0 }, refuse);
    assert.ok(zeroClear.views.length > 0);
    for (const { position } of zeroClear.views) {
      assert.ok(boxDist(wardrobeBounds, position) > 0, `zero-clearance eye inside/on solid: ${JSON.stringify(position)}`);
    }

    // 3. Rotated box AABB corner: a 45-degree rotated 2 x 2 x 0.4 slab centered at (7, 1, 2)
    //    has world AABB x in [6.15, 7.85], z in [1.15, 2.85]; an eye constrained to the empty
    //    AABB corner (x in [6.2, 6.4], z in [2.6, 2.8]) is OUTSIDE the rotated solid and MUST
    //    be admitted (no whole-AABB veto!), while an eye constrained strictly inside the rotated
    //    core is rejected!
    const rot45 = prepareAxisAngle({ x: 0, y: 1, z: 0 })(45);
    const rotBounds: IAutoMovieWorldBounds = {
      min: { x: 6.1, y: 0, z: 1.1 },
      max: { x: 7.9, y: 2.0, z: 2.9 },
    };
    const withRotBox = addDrawingPlacement(
      bedroomState,
      "set/rot-slab",
      { position: { x: 7.0, y: 1.0, z: 2.0 }, rotation: rot45 },
      rotBounds,
      makeBoxModel("rot-slab", 2.0, 2.0, 0.4),
    );
    const cornerOnly = roomViews(
      withRotBox,
      "set/house/ground/bedroom",
      {
        ...LIMITS,
        clearance: 0.05,
        stands: (p) => p.x >= 6.2 && p.x <= 6.4 && p.z >= 2.6 && p.z <= 2.8 && p.y >= 0.5 && p.y <= 1.5,
      },
      refuse,
    );
    assert.ok(cornerOnly.views.length > 0, "empty corner of rotated box AABB must remain valid");
    const coreOnly = roomViews(
      withRotBox,
      "set/house/ground/bedroom",
      {
        ...LIMITS,
        clearance: 0,
        stands: (p) => Math.abs(p.x - 7.0) < 0.05 && Math.abs(p.z - 2.0) < 0.05 && p.y >= 0.5 && p.y <= 1.5,
      },
      refuse,
    );
    assert.equal(coreOnly.views.length, 0, "eye strictly inside rotated solid must be rejected");

    // 4. Concave closed nonconvex mesh (U-shape closed prism): eye in concave pocket is allowed,
    //    eye inside the closed back wall of the U is rejected!
    //    Build closed U-shape from 3 welded boxes OR 1 single closed nonconvex prism mesh (back + 2 arms).
    //    Outer U polygon in XZ (CCW): (0,0)-(2,0)-(2,2)-(1.5,2)-(1.5,0.5)-(0.5,0.5)-(0.5,2)-(0,2), y in [0, 2].
    const makeClosedU = (): IAutoMovieModel => {
      const poly: readonly [number, number][] = [
        [0, 0], [2, 0], [2, 2], [1.5, 2], [1.5, 0.5], [0.5, 0.5], [0.5, 2], [0, 2],
      ];
      const pos: number[] = [];
      const idx: number[] = [];
      const n: number = poly.length;
      // Bottom ring 0..n-1 (y=0), top ring n..2n-1 (y=2)
      for (const [x, z] of poly) pos.push(x, 0, z);
      for (const [x, z] of poly) pos.push(x, 2, z);
      // Side walls (outward CCW)
      for (let i: number = 0; i < n; ++i) {
        const j: number = (i + 1) % n;
        idx.push(i, j, n + j, i, n + j, n + i);
      }
      // Top cap (y=2, +Y outward -> CW in (x,z) = reverse of poly) split into 3 quads:
      // Left arm (0,5,6,7), back bar (0,1,4,5), right arm (1,2,3,4).
      const addCap = (a: number, b: number, c: number, d: number, top: boolean): void => {
        const off: number = top ? n : 0;
        if (top) idx.push(off + a, off + b, off + c, off + a, off + c, off + d);
        else idx.push(off + a, off + c, off + b, off + a, off + d, off + c);
      };
      addCap(0, 5, 6, 7, true);
      addCap(0, 1, 4, 5, true);
      addCap(1, 2, 3, 4, true);
      addCap(0, 5, 6, 7, false);
      addCap(0, 1, 4, 5, false);
      addCap(1, 2, 3, 4, false);
      return {
        id: "concave-u",
        name: null,
        origin: "generated",
        body: null,
        materials: [],
        asset: null,
        parts: [{
          id: "u-mesh",
          name: null,
          attachedBone: null,
          transform: null,
          geometry: { type: "mesh", mesh: { positions: pos, indices: idx, normals: null, uvs: null, skin: null } },
          material: "default",
        }],
      };
    };
    const withConcave = addDrawingPlacement(
      bedroomState,
      "set/concave-u",
      environmentFrame({ x: 6.0, y: 0, z: 1.0 }),
      { min: { x: 6.0, y: 0, z: 1.0 }, max: { x: 8.0, y: 2.0, z: 3.0 } },
      makeClosedU(),
    );
    // Pocket spans world x in (6.5, 7.5), z in (1.5, 3.0), y in (0, 2.0) — strictly inside AABB, outside solid!
    const pocketViews = roomViews(
      withConcave,
      "set/house/ground/bedroom",
      {
        ...LIMITS,
        clearance: 0.1,
        stands: (p) => p.x >= 6.8 && p.x <= 7.2 && p.z >= 2.0 && p.z <= 2.6 && p.y >= 0.5 && p.y <= 1.5,
      },
      refuse,
    );
    assert.ok(pocketViews.views.length > 0, "concave pocket inside closed nonconvex mesh AABB must remain valid");
    // Back bar spans world x in [6.0, 8.0], z in [1.0, 1.5] — strictly inside solid!
    const solidBarViews = roomViews(
      withConcave,
      "set/house/ground/bedroom",
      {
        ...LIMITS,
        clearance: 0,
        stands: (p) => p.x >= 6.8 && p.x <= 7.2 && p.z >= 1.15 && p.z <= 1.35 && p.y >= 0.5 && p.y <= 1.5,
      },
      refuse,
    );
    assert.equal(solidBarViews.views.length, 0, "eye inside closed nonconvex mesh wall must be rejected");

    // 5. Open screen (box missing top face -> fails isClosedOrientedMesh):
    //    still occludes room faces behind it, does NOT reject an eye inside its open interior!
    const openBoxTess = tessellateBox(1.2, 2.0, 1.2);
    // Drop the +Y face (face index 2: 6 indices starting at index 12).
    const openIndices = [...openBoxTess.indices.slice(0, 12), ...openBoxTess.indices.slice(18)];
    const openScreenModel: IAutoMovieModel = {
      id: "open-screen",
      name: null,
      origin: "generated",
      body: null,
      materials: [],
      asset: null,
      parts: [{
        id: "open-shell",
        name: null,
        attachedBone: null,
        transform: null,
        geometry: {
          type: "mesh",
          mesh: { positions: openBoxTess.positions, indices: openIndices, normals: null, uvs: null, skin: null },
        },
        material: "default",
      }],
    };
    const withOpenScreen = addDrawingPlacement(
      bedroomState,
      "set/open-screen",
      environmentFrame({ x: 7.0, y: 1.0, z: 2.0 }),
      { min: { x: 6.4, y: 0, z: 1.4 }, max: { x: 7.6, y: 2.0, z: 2.6 } },
      openScreenModel,
    );
    const openInsideViews = roomViews(
      withOpenScreen,
      "set/house/ground/bedroom",
      {
        ...LIMITS,
        clearance: 0.1,
        stands: (p) => Math.abs(p.x - 7.0) < 0.15 && Math.abs(p.z - 2.0) < 0.15 && p.y >= 0.5 && p.y <= 1.5,
      },
      refuse,
    );
    assert.ok(openInsideViews.views.length > 0, "open non-closed mesh must not mark interior occupied");
    const openFull = roomViews(withOpenScreen, "set/house/ground/bedroom", LIMITS, refuse);
    assert.ok(openFull.read <= bareBed.read);

    // 6. Translated, scaled, visible and hidden instances:
    //    visible scaled 2x box instance at (7.0, 1.0, 2.0) (world 1.6 x 2.0 x 1.6) rejects interior eyes;
    //    hidden instance (`visible: false`) allows interior eyes!
    const unitCube = makeBoxModel("inst-cube", 0.8, 1.0, 0.8);
    const makeInstState = (visible: boolean): IEnvironmentState => ({
      ...bedroomState,
      instanceModels: [{ key: "cube-key", model: unitCube }],
      instances: [{
        path: ["set", "props"],
        frame: environmentFrame({ x: 5.0, y: 0, z: 0 }),
        prototypes: [{ id: "c", model: { key: "cube-key" } as unknown as IEnvironmentState["instances"][number]["prototypes"][number]["model"] }],
        transforms: [{
          id: "0",
          prototype: "c",
          translation: { x: 2.0, y: 1.0, z: 2.0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 2, y: 2, z: 2 },
          visible,
        }],
      }],
    });
    const instCenterStands = (p: IAutoMovieVector3): boolean =>
      Math.abs(p.x - 7.0) < 0.15 && Math.abs(p.z - 2.0) < 0.15 && p.y >= 0.5 && p.y <= 1.5;
    const visInst = roomViews(
      makeInstState(true),
      "set/house/ground/bedroom",
      { ...LIMITS, clearance: 0.1, stands: instCenterStands },
      refuse,
    );
    assert.equal(visInst.views.length, 0, "visible scaled instance must reject interior eyes");
    const hidInst = roomViews(
      makeInstState(false),
      "set/house/ground/bedroom",
      { ...LIMITS, clearance: 0.1, stands: instCenterStands },
      refuse,
    );
    assert.ok(hidInst.views.length > 0, "hidden instance must neither occlude nor occupy");
  });
});

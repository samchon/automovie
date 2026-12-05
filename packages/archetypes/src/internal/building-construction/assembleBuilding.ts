import {
  AutoMovieEngineBeat,
  AutoMovieEngineBuiltEnvironment,
  AutoMovieEngineBuiltEnvironmentWorkflow,
  AutoMovieEngineGeometry,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieClip,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieModel,
  IAutoMoviePlanarPoint,
  IAutoMovieProfilePoint,
  IAutoMoviePropSpec,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWallOpening,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { deriveArchetypeSeed } from "../seeded-parameters/deriveArchetypeSeed";
import { buildingDoor } from "./buildingDoor";
import type { IBuildingDoorDoor } from "./IBuildingDoorDoor";
import { buildingModel } from "./buildingModel";
import type { IBuildingPlansPlan } from "./IBuildingPlansPlan";
import type { IBuildingPlansLevel } from "./IBuildingPlansLevel";
import { buildingRegionModel } from "./buildingRegionModel";
import { buildingWalls } from "./buildingWalls";
import type { IBuildingWallsWall } from "./IBuildingWallsWall";
import type { IBuildingWallsBinding } from "./IBuildingWallsBinding";
import { emitBuildingRoom } from "./emitBuildingRoom";
import { emitBuildingStair } from "./emitBuildingStair";

/**
 * Lower an admitted upright building plan to normal stage, runtime and anchor
 * records.
 */
export function assembleBuilding(
  plan: IBuildingPlansPlan,
  context: IAutoMovieEnvironmentModule.IContext,
): IAutoMovieEnvironmentContribution {
  const assembly: IAssembly = {
    environment: {
      id: context.id,
      version: 1,
      units: "meter",
      buildings: [{ id: ROOT, element: ROOT, space: ROOT }],
      models: [],
      modelReferences: [],
      elements: [
        {
          id: ROOT,
          kind: "building",
          parent: null,
          transform: context.frame,
          model: null,
          space: ROOT,
        },
      ],
      spaces: [{ id: ROOT, kind: "building", parent: null, cells: [] }],
      surfaces: [],
      walkable: [],
      boundaries: [],
      openings: [],
      connectors: [],
    },
    anchors: Object.create(null),
    props: [],
    clips: [],
  };
  if (plan.kind === "facade") {
    const model: IAutoMovieModel = buildingRegionModel(
      context.id + "/facade",
      "facade",
      plan.region.rings,
      plan.height,
      plan.color,
    );
    addElement(
      assembly,
      "facade",
      "facade",
      ROOT,
      horizontalPlate(plan.height / 2),
      model,
    );
  } else {
    for (const level of plan.levels) {
      for (const room of level.rooms)
        emitBuildingRoom(
          assembly.environment,
          assembly.anchors,
          ROOT,
          level,
          room,
          plan.slab,
          plan.color,
          context.frame,
        );
      const walls: IBuildingWallsWall[] = buildingWalls(level);
      const joints: IWallJoints = planWallJoints(walls, plan.wall);
      for (const [place, wall] of walls.entries())
        addWall(
          assembly,
          level,
          wall,
          plan.wall,
          plan.color,
          context,
          joints.trims[place] ?? { from: 0, to: 0 },
        );
      addWallJoints(assembly, level, joints, plan.color);
    }
    for (const stair of plan.stairs) {
      emitBuildingStair(assembly.environment, ROOT, context.frame, stair);
      assembly.anchors[`stairs/${stair.id}/from`] =
        AutoMovieArchetypeFrame.compose(
          context.frame,
          frame(stair.endpoints[0]),
        );
      assembly.anchors[`stairs/${stair.id}/to`] =
        AutoMovieArchetypeFrame.compose(
          context.frame,
          frame(stair.endpoints[1]),
        );
    }
  }
  return {
    ...AutoMovieEngineBuiltEnvironmentWorkflow.lowerBuiltEnvironment(
      assembly.environment,
    ),
    anchors: assembly.anchors,
    ...(assembly.props.length === 0 ? {} : { props: assembly.props }),
    ...(assembly.clips.length === 0 ? {} : { objectMotions: assembly.clips }),
  };
}

/**
 * Root element and root space share this identity in their independent tables.
 */
const ROOT: string = "structure";

/**
 * The one panel id of a stock door's opening operation.
 */
const DOOR_PANEL: string = "leaf";

/**
 * Optional scene records assembled from the checked source geometry.
 */
interface IAssembly {
  /**
   * One building graph and its visible model inventory.
   */
  environment: IAutoMovieBuiltEnvironment;

  /**
   * Module-local names of world-space attachment frames.
   */
  anchors: Record<string, IAutoMovieTransform>;

  /**
   * Live leaf placements, whose model and node identities agree.
   */
  props: IAutoMoviePropSpec[];

  /**
   * Scene-node rotation clips for the leaf's authored motion.
   */
  clips: IAutoMovieClip[];
}

/**
 * Record one shared or exterior wall and pass its owned apertures to the mesh
 * kernel. Its boundary spans the whole segment, while its solid stops where a
 * joint at either end takes over (`planWallJoints`), so no two solids of the
 * building overlap.
 */
function addWall(
  assembly: IAssembly,
  level: IBuildingPlansLevel,
  wall: IBuildingWallsWall,
  thickness: number,
  color: string,
  context: IAutoMovieEnvironmentModule.IContext,
  trim: IWallTrim,
): void {
  const dx: number = wall.to.x - wall.from.x;
  const dz: number = wall.to.y - wall.from.y;
  const width: number = Math.hypot(dx, dz);
  const local: IAutoMovieTransform = frame(
    AutoMovieEngineVector3.create(wall.from.x, level.elevation, wall.from.y),
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.create(0, 1, 0),
    )(Math.atan2(-dz, dx) / AutoMovieEngineQuaternion.DEG2RAD),
  );
  const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    context.frame,
    local,
  );
  const id: string = `${level.id}/wall/${wall.key}`;
  const spaces: string[] = [wall.left, wall.right].flatMap(
    (room: string | null): string[] =>
      room === null ? [] : [`${level.id}/${room}`],
  );
  assembly.environment.boundaries.push({
    id,
    kind: spaces.length === 1 ? "exterior" : "partition",
    spaces,
    elements: [id],
    face: {
      origin: world.translation,
      rotation: world.rotation,
      thickness,
      outline: rectangle(0, 0, width, level.height),
    },
  });
  for (const binding of wall.openings)
    addOpening(assembly, level, id, width, thickness, binding, local, context);
  const cut: ReturnType<
    typeof AutoMovieEngineBuiltEnvironment.boundaryWallCut
  > = AutoMovieEngineBuiltEnvironment.boundaryWallCut(assembly.environment, id);
  const solid: number = cut.width - trim.from - trim.to;
  const center: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    local,
    frame(
      AutoMovieEngineVector3.create(trim.from + solid / 2, level.height / 2, 0),
    ),
  );
  addElement(
    assembly,
    id,
    "wall",
    spaces[0]!,
    center,
    buildingModel(
      `${context.id}/${id}`,
      "wall",
      {
        type: "mesh",
        mesh: AutoMovieEngineGeometry.buildWall({
          width: solid,
          height: cut.height,
          depth: cut.depth,
          openings: cut.openings.map(
            (opening: IAutoMovieWallOpening): IAutoMovieWallOpening => ({
              ...opening,
              x: opening.x - trim.from,
            }),
          ),
        }),
      },
      color,
    ),
  );
}

/**
 * Resolve a single wall cut into an aperture, named sill, and optional moving
 * leaf.
 */
function addOpening(
  assembly: IAssembly,
  level: IBuildingPlansLevel,
  wall: string,
  wallWidth: number,
  thickness: number,
  binding: IBuildingWallsBinding,
  local: IAutoMovieTransform,
  context: IAutoMovieEnvironmentModule.IContext,
): void {
  const { opening, turn } = binding;
  const leafKey: string = `${level.id}/${opening.id}`;
  const id: string = `${context.id}/${leafKey}`;
  const room: string = `${level.id}/${opening.between.from}`;
  const door: IBuildingDoorDoor | null =
    opening.kind === "door"
      ? buildingDoor(
          id,
          opening,
          context.seed === undefined
            ? undefined
            : deriveArchetypeSeed(context.seed, leafKey),
        )
      : null;
  const width: number = opening.kind === "door" ? door!.width : opening.width;
  const height: number =
    opening.kind === "door" ? door!.height : opening.height;
  const sill: number = opening.kind === "window" ? opening.sill : 0;
  const shift: number = opening.offset ?? 0;
  const center: number = wallWidth / 2 + (turn ? -shift : shift);
  if (
    width <= 0 ||
    height <= 0 ||
    sill < 0 ||
    sill + height >= level.height ||
    center - width / 2 <= thickness / 2 ||
    center + width / 2 >= wallWidth - thickness / 2
  )
    throw new Error(
      `opening "${id}" does not fit its wall's width, clear height or end joints`,
    );
  const facing: IAutoMovieQuaternion = turn
    ? AutoMovieEngineQuaternion.prepareAxisAngle(
        AutoMovieEngineVector3.create(0, 1, 0),
      )(180)
    : AutoMovieEngineQuaternion.identity();
  const datum: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    local,
    frame(AutoMovieEngineVector3.create(center, sill, 0), facing),
  );
  const world: IAutoMovieTransform = AutoMovieArchetypeFrame.compose(
    context.frame,
    datum,
  );
  assembly.anchors[leafKey] = world;
  const clearWidth: number = door?.clearWidth ?? width;
  const clearHeight: number = door?.clearHeight ?? height;
  const clearCenter: number = door?.clearCenter ?? 0;
  if (opening.kind !== "window")
    for (const [edge, x, y] of [
      ["left", clearCenter - clearWidth / 2, 0],
      ["right", clearCenter + clearWidth / 2, 0],
      ["head", clearCenter, clearHeight],
    ] as const)
      assembly.anchors[`${leafKey}/clear/${edge}`] =
        AutoMovieArchetypeFrame.compose(
          world,
          frame(AutoMovieEngineVector3.create(x, y, 0)),
        );
  // A door states its leaf's travel as one revolute panel standing `closed`, so
  // lowering stages the leaf exactly as its rest pose while the display clip
  // still drives the swing; the swept volume and the clearance report read it.
  assembly.environment.openings.push({
    id: leafKey,
    kind: opening.kind,
    boundary: wall,
    fill: door === null ? null : leafKey,
    profile: { outline: rectangle(center - width / 2, sill, width, height) },
    ...(door === null
      ? {}
      : {
          operation: {
            panels: [
              {
                id: DOOR_PANEL,
                element: leafKey,
                width: door.panel.width,
                height: door.panel.height,
                motion: door.panel.motion,
              },
            ],
            states: [
              { id: "closed", panels: [{ panel: DOOR_PANEL, value: 0 }] },
              {
                id: "open",
                panels: [{ panel: DOOR_PANEL, value: door.panel.open }],
              },
            ],
            state: "closed",
            hardware: [
              { id: "frame", kind: "frame", element: `${leafKey}/frame` },
            ],
          },
        }),
  });
  let availableFrom: number | undefined;
  if (opening.kind === "door" && door !== null) {
    addElement(
      assembly,
      `${leafKey}/frame`,
      "door frame",
      room,
      datum,
      door.fixed,
    );
    addElement(
      assembly,
      leafKey,
      "door leaf",
      room,
      AutoMovieArchetypeFrame.compose(datum, door.leafFrame),
      door.leaf,
    );
    assembly.props.push({ node: id, model: door.leaf, articulation: null });
    const clip: IAutoMovieClip | null = door.clip(
      AutoMovieEngineQuaternion.multiply(
        world.rotation,
        door.leafFrame.rotation,
      ),
    );
    if (clip !== null) assembly.clips.push(clip);
    const swing: typeof opening.swing = opening.swing;
    if (swing === undefined || swing.degrees < 90) return;
    availableFrom = swing.from + (swing.to - swing.from) * (90 / swing.degrees);
  }
  if (opening.kind !== "window")
    addThreshold(
      assembly,
      leafKey,
      level.id,
      opening.between.from,
      opening.between.to,
      world,
      thickness,
      clearWidth,
      clearCenter,
      clearHeight,
      availableFrom,
    );
}

/**
 * Let the opening's own clear footprint bridge the wall's depth at sill
 * elevation, and join an indoor room pair through it by a passage connector.
 * Both open at `availableFrom` when it is given.
 */
function addThreshold(
  assembly: IAssembly,
  opening: string,
  level: string,
  fromRoom: string,
  toRoom: string | null,
  world: IAutoMovieTransform,
  thickness: number,
  width: number,
  center: number,
  clearance: number,
  availableFrom: number | undefined,
): void {
  const id: string = `${assembly.environment.id}/${opening}/threshold`;
  const room: string = `${level}/${fromRoom}`;
  assembly.environment.surfaces.push({
    space: room,
    surface: {
      id,
      kind: "floor",
      polygon: rectangle(
        center - width / 2,
        -thickness / 2,
        width,
        thickness,
      ).map(
        (point: IAutoMoviePlanarPoint): IAutoMovieVector3 =>
          AutoMovieEngineBeat.placeTransformedPoint(
            world,
            AutoMovieEngineVector3.create(point.x, 0, point.y),
          ),
      ),
      height: { kind: "constant", value: world.translation.y },
      ...(availableFrom === undefined ? {} : { availableStart: availableFrom }),
    },
  });
  assembly.environment.walkable.push(id);
  // A swinging door's passage opens with its threshold, when the leaf clears
  // the doorway, so a route planned before then finds it closed rather than
  // finding no way through at all.
  if (toRoom !== null) {
    const connector: IAutoMovieBuiltConnector = {
      id: opening,
      kind: "passage",
      from: room,
      to: `${level}/${toRoom}`,
      bidirectional: true,
      route: [-thickness / 2, thickness / 2].map(
        (z: number): IAutoMovieVector3 =>
          AutoMovieEngineBeat.placeTransformedPoint(
            world,
            AutoMovieEngineVector3.create(center, 0, z),
          ),
      ),
      width,
      clearHeight: clearance,
      elements: [],
      ...(availableFrom === undefined ? {} : { availableFrom }),
    };
    assembly.environment.connectors.push(connector);
  }
}

/**
 * How far each wall's solid stops short of its segment's ends, metres.
 */
interface IWallTrim {
  from: number;
  to: number;
}

/**
 * The walls' junctions on one storey: each wall's trim and each junction's
 * outline in plan.
 */
interface IWallJoints {
  trims: (IWallTrim | undefined)[];
  hulls: { key: string; hull: IAutoMovieVector3[] }[];
}

/**
 * Plan a beveled wall junction only where noncollinear edge caps meet.
 *
 * At a junction each wall's solid stops where every other wall's slab there
 * has left it: half the thickness times `cot(theta / 2)` for walls `theta`
 * apart, which is half the thickness at a right angle and nothing for walls in
 * line, and no less than half the thickness times `sin(theta)`, so a wide
 * angle's cap clears the other wall's side. The junction is the hull of the
 * walls' side faces at the point and their stopped caps: it fills the corner
 * the walls left, touching each wall's cap rather than overlapping its solid,
 * with the bevel of the uncut walls' outside corner.
 */
function planWallJoints(
  walls: readonly IBuildingWallsWall[],
  thickness: number,
): IWallJoints {
  const half: number = thickness / 2;
  // The ends at each junction, found by the junction's point.
  const ends: { key: string; list: IWallEnd[] }[] = [];
  for (const [place, wall] of walls.entries()) {
    const length: number = Math.hypot(
      wall.to.x - wall.from.x,
      wall.to.y - wall.from.y,
    );
    for (const [side, at, sign] of [
      ["from", wall.from, 1],
      ["to", wall.to, -1],
    ] as const) {
      const key: string = `${at.x},${at.y}`;
      let junction: { key: string; list: IWallEnd[] } | undefined = ends.find(
        (each: { key: string }): boolean => each.key === key,
      );
      if (junction === undefined) {
        junction = { key, list: [] };
        ends.push(junction);
      }
      const list: IWallEnd[] = junction.list;
      list.push({
        wall: place,
        side,
        point: AutoMovieEngineVector3.create(at.x, 0, at.y),
        along: AutoMovieEngineVector3.create(
          (sign * (wall.to.x - wall.from.x)) / length,
          0,
          (sign * (wall.to.y - wall.from.y)) / length,
        ),
      });
    }
  }
  const trims: (IWallTrim | undefined)[] = [];
  const hulls: { key: string; hull: IAutoMovieVector3[] }[] = [];
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  for (const { key, list } of ends) {
    const sides = (end: IWallEnd, from: number): IAutoMovieVector3[] => {
      const center: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        end.point,
        end.along,
        from,
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        -end.along.z * half,
        0,
        end.along.x * half,
      );
      return [
        AutoMovieEngineVector3.add(center, across),
        AutoMovieEngineVector3.subtract(center, across),
      ];
    };
    const faces: IAutoMovieVector3[] = list.flatMap(
      (end: IWallEnd): IAutoMovieVector3[] => sides(end, 0),
    );
    if (hullOf(faces).length < 3) continue;
    const caps: IAutoMovieVector3[] = [];
    for (const end of list) {
      let stop: number = 0;
      for (const other of list) {
        if (other === end) continue;
        const cosine: number = AutoMovieEngineVector3.dot(
          end.along,
          other.along,
        );
        const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
        if (sine === 0) continue;
        stop = Math.max(stop, half * Math.max((1 + cosine) / sine, sine));
      }
      const trim: IWallTrim = trims[end.wall] ?? { from: 0, to: 0 };
      trim[end.side] = stop;
      trims[end.wall] = trim;
      caps.push(...sides(end, stop));
    }
    hulls.push({
      key,
      hull: hullOf([...faces, ...caps]),
    });
  }
  return { trims, hulls };
}

/**
 * One wall's end at a junction: the point, and the wall's direction away from
 * it in plan.
 */
interface IWallEnd {
  wall: number;
  side: "from" | "to";
  point: IAutoMovieVector3;
  along: IAutoMovieVector3;
}

/**
 * Build each planned wall junction.
 */
function addWallJoints(
  assembly: IAssembly,
  level: IBuildingPlansLevel,
  joints: IWallJoints,
  color: string,
): void {
  for (const { key, hull } of joints.hulls) {
    const id: string = `${level.id}/joint/${key}`;
    addElement(
      assembly,
      id,
      "wall joint",
      null,
      horizontalPlate(level.elevation + level.height / 2),
      buildingRegionModel(
        `${assembly.environment.id}/${id}`,
        "wall joint",
        [
          hull.map(
            (point: IAutoMovieVector3): IAutoMovieProfilePoint => ({
              x: point.x,
              y: point.z,
            }),
          ),
        ],
        level.height,
        color,
      ),
    );
  }
}

/**
 * Add a scoped geometry model and place it as one owned building element.
 */
function addElement(
  assembly: IAssembly,
  id: string,
  kind: string,
  space: string | null,
  transform: IAutoMovieTransform,
  model: IAutoMovieModel,
): void {
  assembly.environment.models.push(model);
  assembly.environment.elements.push({
    id,
    kind,
    space,
    transform,
    model: model.id,
    parent: ROOT,
  });
}

/**
 * Store the corners of a rectangular face in its local plane.
 */
function rectangle(
  x: number,
  y: number,
  width: number,
  height: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

/**
 * Orient geometry authored in XY so the planar y becomes the building Z.
 */
function horizontalPlate(y: number): IAutoMovieTransform {
  return frame(
    AutoMovieEngineVector3.create(0, y, 0),
    AutoMovieEngineQuaternion.prepareAxisAngle(
      AutoMovieEngineVector3.create(1, 0, 0),
    )(90),
  );
}

/**
 * Rigid unit-scale frame at an explicit origin.
 */
function frame(
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity(),
): IAutoMovieTransform {
  return {
    translation,
    rotation,
    scale: AutoMovieEngineVector3.create(1, 1, 1),
  };
}

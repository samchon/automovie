import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentLevel,
  IAutoMovieModel,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieTransform,
} from "@automovie/interface";

import { MODEL_ACOUSTIC } from "../../model-compiler/properties/MODEL_ACOUSTIC";
import { compose } from "../../rigid-transforms/transform/compose";
import { identity } from "../../rigid-transforms/transform/identity";
import { of } from "../../rigid-transforms/transform/of";
import { identity as unturned } from "../../rotation/quaternion/identity";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentDraft } from "../IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentRoom } from "../IEnvironmentRoom";
import type { IEnvironmentRoomSide } from "../IEnvironmentRoomSide";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { IEnvironmentStep } from "../IEnvironmentStep";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { admitEnvironmentFinish } from "../admitEnvironmentFinish";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { describeEnvironmentId } from "../describeEnvironmentId";
import { keyEnvironmentResult } from "../keyEnvironmentResult";
import { layEnvironmentPlate } from "../layEnvironmentPlate";
import { measureEnvironmentGap } from "../measureEnvironmentGap";
import { measureEnvironmentMargin } from "../measureEnvironmentMargin";
import { pieceEnvironmentLeaves } from "../pieceEnvironmentLeaves";
import { BUILDING_ROOT } from "./BUILDING_ROOT";
import type { IBuildingOpening } from "./IBuildingOpening";
import type { IBuildingPiece } from "./IBuildingPiece";
import type { IBuildingRoomFloor } from "./IBuildingRoomFloor";
import type { IBuildingStairPlan } from "./IBuildingStairPlan";
import type { IBuildingStorey } from "./IBuildingStorey";
import type { IBuildingStoreyPlan } from "./IBuildingStoreyPlan";
import type { IBuildingWallFaces } from "./IBuildingWallFaces";
import type { IBuildingWallSpan } from "./IBuildingWallSpan";
import { cutBuildingFloor } from "./cutBuildingFloor";
import { dressBuildingWalls } from "./dressBuildingWalls";
import { joinBuildingWalls } from "./joinBuildingWalls";
import { layBuildingRoom } from "./layBuildingRoom";
import { nameBuildingPart } from "./nameBuildingPart";
import { nameBuildingWall } from "./nameBuildingWall";
import { placeBuildingOpenings } from "./placeBuildingOpenings";
import { planBuildingStair } from "./planBuildingStair";
import { planBuildingStorey } from "./planBuildingStorey";
import { raiseBuildingWall } from "./raiseBuildingWall";
import { recordBuilding } from "./recordBuilding";
import { regionOfBuildingRings } from "./regionOfBuildingRings";
import { spanBuildingWall } from "./spanBuildingWall";
import { traceBuildingFootprint } from "./traceBuildingFootprint";

/**
 * Draft a building from its rooms: the walls they share, their openings, the
 * slabs and the flights between storeys.
 */
export function draftEnvironmentBuilding(
  content: IAutoMovieEnvironmentBuilding,
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  let refused: boolean = false;
  const report = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  const { finish, slabThickness } = content;
  for (const name of ["wallThickness", "slabThickness"] as const)
    admitEnvironmentNumber(
      name,
      content[name],
      { minimum: 0, maximum: null, unit: "m", open: "minimum" },
      report,
    );
  admitEnvironmentFinish(finish, "finish", report);
  if (content.floor !== undefined)
    admitEnvironmentFinish(content.floor, "floor", report);
  admitNames(content, report);
  const elevations: number[] = stackLevels(content, report);
  if (refused) return null;

  const watched: IEnvironmentDraftContext = {
    report,
    model: (source, path) => {
      const read = context.model(source, path);
      refused ||= read === null;
      return read;
    },
  };
  const anchors: Map<string, IAutoMovieTransform> = new Map();
  const rooms: Map<string, IEnvironmentRoom> = new Map();
  const pieces: IBuildingPiece[] = [];
  const drafts: (IStoreyDraft | null)[] = content.levels.map(
    (level: IAutoMovieEnvironmentLevel, at: number): IStoreyDraft | null =>
      draftStorey(level, elevations[at]!),
  );
  const stairs: IBuildingStairPlan[] = [];
  const cuts: Map<string, ICut[]> = new Map();
  for (const stated of content.stairs ?? []) {
    const path: string = `stairs.${stated.id}`;
    const stair: IBuildingStairPlan | null = planBuildingStair(
      content,
      elevations,
      stated,
      path,
      report,
    );
    if (stair === null) continue;
    stairs.push(stair);
    // The flight stands in the lower room, and both slabs are open above it.
    cutRoom(stair.from.level, stair.from.room, {
      path,
      ring: stair.plan,
      ceiling: stair.cut,
    });
    cutRoom(stair.to.level, stair.to.room, { path, ring: stair.cut, floor: stair.cut });
  }
  const storeys: IBuildingStorey[] = drafts.flatMap((draft): IBuildingStorey[] =>
    draft === null ? [] : [finishStorey(draft)],
  );
  if (refused) return null;

  for (const stair of stairs) {
    for (const [end, { translation }] of [
      ["from", stair.foot],
      ["to", stair.head],
    ] as const)
      anchors.set(`stairs/${stair.id}/${end}`, of(translation, unturned()));
    buildSteps(stair);
  }
  const ground: IStoreyDraft = drafts[0]!;
  return {
    anchors,
    rooms,
    footprint: {
      floor: ground.elevation,
      rings: traceBuildingFootprint(ground.plan, ground.faces),
    },
    expand: ({ entry, name, report }: IEnvironmentScope): IEnvironmentStep[] => {
      const origin: string = keyEnvironmentResult("anchor", entry);
      return [
        {
          id: keyEnvironmentResult("form", entry),
          needs: [{ id: origin, path: "levels" }],
          run: (read): IEnvironmentForm | undefined =>
            recordBuilding(
              name,
              read<IAutoMovieTransform>(origin),
              {
                storeys,
                stairs,
                pieces,
                acoustic:
                  finish.material === undefined
                    ? null
                    : MODEL_ACOUSTIC[finish.material],
              },
              report,
            ) ?? undefined,
        },
      ];
    },
  };

  function cutRoom(level: string, room: string, cut: ICut): void {
    const key: string = `${level}/${room}`;
    cuts.set(key, [...(cuts.get(key) ?? []), cut]);
  }

  /** Find the walls of a storey and bind its openings. */
  function draftStorey(
    level: IAutoMovieEnvironmentLevel,
    elevation: number,
  ): IStoreyDraft | null {
    const path: string = `levels.${level.id}`;
    const bare: IBuildingStoreyPlan | null = planBuildingStorey(
      level,
      path,
      content,
      report,
    );
    if (bare === null) return null;
    const plan: IBuildingStoreyPlan = dressBuildingWalls(
      bare,
      level.walls ?? [],
      `${path}.walls`,
      report,
    );
    const faces: IBuildingWallFaces[] | null = joinBuildingWalls(
      plan,
      path,
      report,
    );
    if (faces === null) return null;
    const spans: IBuildingWallSpan[] = plan.walls.map(
      (wall, at): IBuildingWallSpan =>
        spanBuildingWall(plan, wall, faces[at]!, elevation),
    );
    return {
      level,
      path,
      elevation,
      plan,
      faces,
      spans,
      openings: placeBuildingOpenings(plan, spans, level, path, watched),
    };
  }

  /** Build a storey, when nothing in the building is refused. */
  function finishStorey(draft: IStoreyDraft): IBuildingStorey {
    const { level, path, elevation, plan, faces, spans, openings } = draft;
    const floors: IAutoMovieRegionTriangulation[][] = [];
    for (const room of plan.rooms) {
      const name: string = `${level.id}/${room.id}`;
      const axis: string = `${path}.rooms.${room.id}`;
      const { slab, sides }: IBuildingRoomFloor = layBuildingRoom(
        plan,
        faces,
        room,
      );
      const rings: IAutoMoviePlanarPoint[][] = sides.map(
        (ring): IAutoMoviePlanarPoint[] => ring.map(({ from }) => from),
      );
      const own: readonly ICut[] = cuts.get(name) ?? [];
      if (
        regionOfBuildingRings(rings, axis, report) === null ||
        !admitFlights(own, rings, room.id)
      )
        continue;
      const holes = (side: "floor" | "ceiling") =>
        own.flatMap((cut) => (cut[side] === undefined ? [] : [cut[side]!]));
      const free: IAutoMovieRegionTriangulation[] | null = cutBuildingFloor(
        rings,
        holes("floor"),
        axis,
        report,
      );
      if (free === null) continue;
      floors.push(free);
      anchors.set(
        name,
        of({ x: room.middle.x, y: elevation, z: room.middle.y }, unturned()),
      );
      rooms.set(name, stand(sides, own, room.middle));
      for (const [kind, bottom] of [
        ["floor", elevation - slabThickness],
        ["ceiling", elevation + level.height],
      ] as const) {
        const areas: IAutoMovieRegionTriangulation[] | null = cutBuildingFloor(
          slab,
          holes(kind),
          axis,
          report,
        );
        if (areas !== null)
          place(
            `${name}/${kind}`,
            kind,
            name,
            identity(),
            areas.map((area, at) =>
              layEnvironmentPlate(
                at === 0 ? "slab" : `slab-${at + 1}`,
                area,
                bottom,
                slabThickness,
              ),
            ),
          );
      }
    }
    for (const [at, wall] of plan.walls.entries()) {
      const name: string = nameBuildingWall(level.id, wall.key);
      const look: IAutoMovieModel | null = refused
        ? null
        : raiseBuildingWall(
            wall,
            spans[at]!,
            level.height,
            openings.flatMap(({ id, wall: host, center, sill, fill }) =>
              host === at
                ? [
                    {
                      id,
                      x: center - fill.width / 2,
                      y: sill,
                      width: fill.width,
                      height: fill.height,
                    },
                  ]
                : [],
            ),
            `${path}.openings`,
            report,
          );
      if (look !== null)
        pieces.push({
          id: name,
          kind: "wall",
          parent: BUILDING_ROOT,
          space: `${level.id}/${(wall.left ?? wall.right)!}`,
          transform: spans[at]!.frame,
          look,
          prop: false,
        });
    }
    for (const opening of openings) fit(level.id, opening);
    return { id: level.id, elevation, height: level.height, plan, spans, openings, floors };
  }

  /** Every flight in a room stands inside its walls and apart from others. */
  function admitFlights(
    flights: readonly ICut[],
    rings: readonly (readonly IAutoMoviePlanarPoint[])[],
    room: string,
  ): boolean {
    let clear: boolean = true;
    for (const [at, { path, ring }] of flights.entries()) {
      const margin: number = measureEnvironmentMargin(ring, rings);
      if (margin < -ENVIRONMENT_TOUCH) {
        clear = false;
        report({
          kind: "parameter",
          axis: path,
          value: margin,
          reason:
            margin === Number.NEGATIVE_INFINITY
              ? `the flight stands outside the room "${room}"`
              : `the flight runs ${-margin} m into a wall of the room "${room}"`,
          fix: "move or turn the run, or make it shorter or narrower",
        });
      }
      for (const other of flights.slice(0, at)) {
        const gap: number = measureEnvironmentGap(ring, other.ring);
        if (gap >= -ENVIRONMENT_TOUCH) continue;
        clear = false;
        report({
          kind: "parameter",
          axis: path,
          value: gap,
          reason: `the flight overlaps "${other.path}" by ${-gap} m in the room "${room}"`,
          fix: "move one of them",
        });
      }
    }
    return clear;
  }

  /** Put what an opening holds in it, with its anchors. */
  function fit(level: string, opening: IBuildingOpening): void {
    const { id, kind, fill, frame } = opening;
    const name: string = `${level}/${id}`;
    const space: string = `${level}/${opening.from}`;
    anchors.set(name, frame);
    const put = (
      site: string,
      local: IAutoMovieTransform,
    ): void => {
      const key: string = `${name}/${site}`;
      if (anchors.has(key))
        report({
          kind: "affordance",
          axis: `levels.${level}.openings.${id}.fill.model`,
          value: site,
          reason: `the model's "${site}" has the name of another anchor of the opening`,
          fix: "rename the joint or site",
        });
      anchors.set(key, local);
    };
    const { clear } = fill;
    if (clear !== null)
      for (const [edge, x, y] of [
        ["left", clear.center - clear.width / 2, clear.foot],
        ["right", clear.center + clear.width / 2, clear.foot],
        ["head", clear.center, clear.foot + clear.height],
      ] as const)
        put(`clear/${edge}`, compose(frame, of({ x, y, z: 0 }, unturned())));
    for (const [site, local] of fill.sites) put(site, compose(frame, local));
    if (fill.frame === null) return;
    const call = (joint: string | null): string =>
      nameBuildingPart(name, fill.leaves, joint);
    if (fill.leaves.some(({ joint }): boolean => call(joint) === call(null)))
      report({
        kind: "affordance",
        axis: `levels.${level}.openings.${id}.fill.joints`,
        value: "frame",
        reason: "the building records what does not move as \"frame\"",
        fix: "rename the joint",
      });
    pieces.push(
      {
        id: call(null),
        kind: `${kind} frame`,
        parent: BUILDING_ROOT,
        space,
        transform: frame,
        look: fill.frame,
        prop: false,
      },
      ...pieceEnvironmentLeaves(call, `${kind} leaf`, space, fill.leaves),
    );
  }

  /** The steps of a flight, each solid down to the lower floor. */
  function buildSteps({ id, from, foot, width, flight }: IBuildingStairPlan): void {
    for (let step: number = 0; step < flight.count; ++step) {
      const region: IAutoMovieRegionTriangulation | null = regionOfBuildingRings(
        [
          [
            { x: -width / 2, y: step * flight.going },
            { x: width / 2, y: step * flight.going },
            { x: width / 2, y: (step + 1) * flight.going },
            { x: -width / 2, y: (step + 1) * flight.going },
          ],
        ],
        `stairs.${id}`,
        report,
      );
      if (region !== null)
        place(`stairs/${id}/step${step + 1}`, "stair", `${from.level}/${from.room}`, foot, [
          layEnvironmentPlate("step", region, 0, (step + 1) * flight.riser),
        ]);
    }
  }

  function place(
    id: string,
    kind: string,
    space: string,
    transform: IAutoMovieTransform,
    parts: Parameters<typeof buildEnvironmentSolid>[3],
  ): void {
    const look: IAutoMovieEnvironmentFinish =
      kind === "floor" ? (content.floor ?? finish) : finish;
    pieces.push({
      id,
      kind,
      parent: BUILDING_ROOT,
      space,
      transform,
      look: buildEnvironmentSolid(kind, kind, look, parts),
      prop: false,
    });
  }
}

/** The free floor in the frame of its room's anchor. */
function stand(
  sides: readonly (readonly IEnvironmentRoomSide[])[],
  flights: readonly ICut[],
  middle: IAutoMoviePlanarPoint,
): IEnvironmentRoom {
  const local = ({ x, y }: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => ({
    x: x - middle.x,
    y: y - middle.y,
  });
  const [outer, ...holes] = sides.map(
    (ring): IEnvironmentRoomSide[] =>
      ring.map(
        ({ edge, from, to }): IEnvironmentRoomSide => ({
          edge,
          from: local(from),
          to: local(to),
        }),
      ),
  );
  return {
    outer: outer!,
    holes,
    taken: flights.map(
      ({ path, ring }): IEnvironmentTaken => ({
        name: path,
        area: ring.map(local),
      }),
    ),
  };
}

function admitNames(
  { levels, stairs }: IAutoMovieEnvironmentBuilding,
  report: (finding: IEnvironmentFinding) => void,
): void {
  if (levels.length === 0)
    report({
      kind: "parameter",
      axis: "levels",
      value: levels,
      reason: "a building has at least one storey",
      fix: "state a storey",
    });
  const flights: readonly string[] = (stairs ?? []).map(({ id }): string => id);
  for (const [list, ids, taken] of [
    // The flights publish their names below `stairs`.
    ["levels", levels.map(({ id }): string => id), flights.length === 0 ? [] : ["stairs"]],
    ["stairs", flights, []],
  ] as const) {
    const names: Set<string> = new Set(taken);
    for (const id of ids) {
      const bad: string | null = names.has(id)
        ? `the building already uses the name "${id}" there`
        : describeEnvironmentId(id);
      names.add(id);
      if (bad !== null)
        report({
          kind: "parameter",
          axis: `${list}.${id}`,
          value: id,
          reason: bad,
          fix: "give each storey and flight a name of its own without a slash",
        });
    }
  }
}

/** Height of each storey's floor, two slabs above the ceiling below it. */
function stackLevels(
  { levels, slabThickness }: IAutoMovieEnvironmentBuilding,
  report: (finding: IEnvironmentFinding) => void,
): number[] {
  const elevations: number[] = [];
  let least: number | null = null;
  for (const { id, height, elevation } of levels) {
    admitEnvironmentNumber(
      `levels.${id}.height`,
      height,
      { minimum: 0, maximum: null, unit: "m", open: "minimum" },
      report,
    );
    const floor: number = elevation ?? least ?? 0;
    if (elevation !== undefined)
      admitEnvironmentNumber(
        `levels.${id}.elevation`,
        elevation,
        {
          minimum: least === null ? null : least - ENVIRONMENT_TOUCH,
          maximum: null,
          unit: "m",
        },
        report,
      );
    elevations.push(floor);
    least = floor + height + 2 * slabThickness;
  }
  return elevations;
}

/** A storey before the flights are known. */
interface IStoreyDraft extends Omit<IBuildingStorey, "id" | "height" | "floors"> {
  readonly level: IAutoMovieEnvironmentLevel;
  readonly path: string;
  readonly faces: readonly IBuildingWallFaces[];
}

/** What a flight takes of one room. */
interface ICut {
  /** Where the building states the flight. */
  readonly path: string;

  /** The area that has to lie inside the room. */
  readonly ring: readonly IAutoMoviePlanarPoint[];

  /** The hole in the room's floor. */
  readonly floor?: readonly IAutoMoviePlanarPoint[];

  /** The hole in its ceiling. */
  readonly ceiling?: readonly IAutoMoviePlanarPoint[];
}

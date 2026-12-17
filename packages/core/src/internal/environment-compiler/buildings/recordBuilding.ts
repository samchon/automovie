import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieMovablePanel,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionRing,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../../rigid-transforms/transform/compose";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import { lowerEnvironmentRecord } from "../lowerEnvironmentRecord";
import { standEnvironmentUpright } from "../standEnvironmentUpright";
import { BUILDING_ROOT } from "./BUILDING_ROOT";
import type { IBuildingLeaf } from "./IBuildingLeaf";
import type { IBuildingOpening } from "./IBuildingOpening";
import type { IBuildingParts } from "./IBuildingParts";
import type { IBuildingStairPlan } from "./IBuildingStairPlan";
import type { IBuildingStorey } from "./IBuildingStorey";
import { nameBuildingPart } from "./nameBuildingPart";
import { nameBuildingWall } from "./nameBuildingWall";
import { prismBuildingCells } from "./prismBuildingCells";

/**
 * Write a building's record in the world and lower it to what a scene reads.
 *
 * The record is that of `assembleBuilding` of automovie `aae68a6b2c`
 * (`building-construction`): rooms as spaces, walls as boundaries with their
 * openings, doors with their travel, floors and steps as walkable surfaces, and
 * doorways and flights as connectors.
 *
 * @param name The prefix of every published id.
 * @param frame The building's frame in the world.
 * @param parts The building.
 * @param report Takes the findings.
 */
export function recordBuilding(
  name: string,
  frame: IAutoMovieTransform,
  parts: IBuildingParts,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentForm | null {
  if (!standEnvironmentUpright("levels", frame, report)) return null;
  const place = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const environment: Pick<
    IAutoMovieBuiltEnvironment,
    "spaces" | "boundaries" | "openings" | "connectors" | "surfaces"
  > = {
    spaces: [],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [],
  };
  for (const storey of parts.storeys) recordStorey(storey);
  for (const stair of parts.stairs) recordStair(stair);
  return lowerEnvironmentRecord(name, frame, parts.pieces, environment, report);

  function recordStorey(storey: IBuildingStorey): void {
    const { id, elevation, height, plan, spans, openings, floors } = storey;
    for (const [at, room] of plan.rooms.entries()) {
      const space: string = `${id}/${room.id}`;
      environment.spaces.push({
        id: space,
        kind: "room",
        parent: BUILDING_ROOT,
        cells: prismBuildingCells(room.region, place, elevation, height),
      });
      for (const [area, { points, rings }] of floors[at]!.entries()) {
        const [polygon, ...holes] = rings.map(
          ({ start, count }: IAutoMovieRegionRing): IAutoMovieVector3[] =>
            points
              .slice(start, start + count)
              .map(({ x, y }: IAutoMoviePlanarPoint) =>
                place({ x, y: elevation, z: y }),
              ),
        );
        walk(space, {
          id: `${name}/${space}/floor${area === 0 ? "" : `-${area + 1}`}`,
          kind: "floor",
          polygon: polygon!,
          ...(holes.length === 0 ? {} : { holes }),
          height: {
            kind: "constant",
            value: frame.translation.y + elevation,
          },
        });
      }
    }
    for (const [at, wall] of plan.walls.entries()) {
      const boundary: string = nameBuildingWall(id, wall.key);
      const spaces: string[] = [wall.left, wall.right].flatMap((room) =>
        room === null ? [] : [`${id}/${room}`],
      );
      const face: IAutoMovieTransform = compose(frame, spans[at]!.frame);
      environment.boundaries.push({
        id: boundary,
        kind: spaces.length === 1 ? "exterior" : "partition",
        spaces,
        elements: [boundary],
        face: {
          origin: face.translation,
          rotation: face.rotation,
          thickness: wall.thickness,
          outline: rectangle(0, 0, spans[at]!.length, height),
        },
      });
      for (const opening of openings)
        if (opening.wall === at)
          recordOpening(id, opening, boundary, wall.thickness);
    }
  }

  function recordOpening(
    level: string,
    opening: IBuildingOpening,
    boundary: string,
    thickness: number,
  ): void {
    const { kind, fill, center, sill, from, to } = opening;
    const id: string = `${level}/${opening.id}`;
    const only: IBuildingLeaf | undefined =
      fill.leaves.length === 1 ? fill.leaves[0] : undefined;
    environment.openings.push({
      id,
      kind,
      boundary,
      fill:
        fill.frame === null
          ? null
          : nameBuildingPart(id, fill.leaves, only?.joint ?? null),
      profile: {
        outline: rectangle(
          center - fill.width / 2,
          sill,
          fill.width,
          fill.height,
        ),
      },
      ...(fill.leaves.length === 0
        ? {}
        : {
            operation: {
              panels: fill.leaves.map(
                (leaf: IBuildingLeaf): IAutoMovieMovablePanel => ({
                  id: leaf.joint,
                  element: nameBuildingPart(id, fill.leaves, leaf.joint),
                  width: leaf.width,
                  height: leaf.height,
                  motion: leaf.motion,
                }),
              ),
              states: [...fill.states],
              state: fill.state,
              hardware: [
                {
                  id: "frame",
                  kind: "frame",
                  element: nameBuildingPart(id, fill.leaves, null),
                },
              ],
            },
          }),
    });
    const { clear } = fill;
    if (clear === null || !fill.passable || sill !== 0) return;
    const world = preparePoint({
      position: compose(frame, opening.frame).translation,
      rotation: compose(frame, opening.frame).rotation,
    });
    const space: string = `${level}/${from}`;
    const half: number = thickness / 2;
    const polygon: IAutoMovieVector3[] = rectangle(
      clear.center - clear.width / 2,
      -half,
      clear.width,
      thickness,
    ).map(({ x, y }: IAutoMoviePlanarPoint) =>
      world({ x, y: clear.foot, z: y }),
    );
    walk(space, {
      id: `${name}/${id}/threshold`,
      kind: "floor",
      polygon,
      height: { kind: "constant", value: polygon[0]!.y },
    });
    if (to === null) return;
    const connector: IAutoMovieBuiltConnector = {
      id,
      kind: "passage",
      from: space,
      to: `${level}/${to}`,
      bidirectional: true,
      route: [-half, half].map((z: number) =>
        world({ x: clear.center, y: clear.foot, z }),
      ),
      width: clear.width,
      clearHeight: clear.height,
      elements: [],
    };
    environment.connectors.push(connector);
  }

  function recordStair(stair: IBuildingStairPlan): void {
    const { from, to, foot, head, width, flight } = stair;
    const id: string = `stairs/${stair.id}`;
    const space: string = `${from.level}/${from.room}`;
    const elements: string[] = [];
    const local: IAutoMovieTransform = compose(frame, foot);
    const world = preparePoint({
      position: local.translation,
      rotation: local.rotation,
    });
    for (let step: number = 0; step < flight.count; ++step) {
      const element: string = `${id}/step${step + 1}`;
      const top: number = (step + 1) * flight.riser;
      elements.push(element);
      walk(space, {
        id: `${name}/${element}`,
        kind: "platform",
        polygon: rectangle(
          -width / 2,
          step * flight.going,
          width,
          flight.going,
        ).map(({ x, y }: IAutoMoviePlanarPoint) => world({ x, y: top, z: y })),
        height: { kind: "constant", value: local.translation.y + top },
      });
    }
    environment.connectors.push({
      id,
      kind: "stair",
      from: space,
      to: `${to.level}/${to.room}`,
      bidirectional: true,
      width,
      clearHeight: stair.clearance,
      route: [place(foot.translation), place(head.translation)],
      steps: { count: flight.count, rise: flight.riser, run: flight.going },
      elements,
    });
  }

  function walk(space: string, surface: IAutoMovieSurface): void {
    environment.surfaces.push({
      space,
      surface: {
        ...surface,
        ...(parts.acoustic === null ? {} : { acoustic: parts.acoustic }),
      },
    });
  }
}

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

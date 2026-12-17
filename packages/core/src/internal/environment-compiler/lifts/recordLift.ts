import type {
  AutoMovieAcousticMaterial,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltOpening,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltSurface,
  IAutoMovieCarriageValue,
  IAutoMovieConnectorCarriage,
  IAutoMovieConnectorState,
  IAutoMovieMovablePanel,
  IAutoMoviePanelValue,
  IAutoMoviePlanarPoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MODEL_ACOUSTIC } from "../../model-compiler/properties/MODEL_ACOUSTIC";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import { BUILDING_ROOT } from "../buildings/BUILDING_ROOT";
import type { IBuildingLeaf } from "../buildings/IBuildingLeaf";
import type { IBuildingPiece } from "../buildings/IBuildingPiece";
import { prismBuildingCells } from "../buildings/prismBuildingCells";
import { regionOfBuildingRings } from "../buildings/regionOfBuildingRings";
import { lowerEnvironmentRecord } from "../lowerEnvironmentRecord";
import { standEnvironmentUpright } from "../standEnvironmentUpright";
import type { ILiftPlan } from "./ILiftPlan";
import type { ILiftStop } from "./ILiftStop";
import { nameLiftSpace } from "./nameLiftSpace";

/**
 * Write a lift's record in the world and lower it.
 *
 * The record is that of `buildLiftEnvironment` of automovie `aae68a6b2c`
 * (`lift-construction/buildLiftEnvironment.ts`): a space at every stop that
 * begins at the car's sill, one front boundary with a doorway at every stop, and
 * one connector whose states stand the car at each stop. The car's doors are
 * carriages of the same connector, so that they move with the car in one state.
 *
 * @param name The prefix of every published id.
 * @param frame The lift's frame in the world.
 * @param plan The lift.
 * @param stops Its stops from the lowest up.
 * @param pieces Everything visible.
 * @param report Takes the findings.
 */
export function recordLift(
  name: string,
  frame: IAutoMovieTransform,
  plan: ILiftPlan,
  stops: readonly ILiftStop[],
  pieces: readonly IBuildingPiece[],
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentForm | null {
  if (!standEnvironmentUpright("stops", frame, report)) return null;
  const { content, car, doors, clear, way, inner, middle, outer, end } = plan;
  const { landing, rest, wall, gap } = content;
  const width: number = landing?.width ?? clear.width;
  const center: number = landing === undefined ? clear.center : 0;
  const region: IAutoMovieRegionTriangulation | null = regionOfBuildingRings(
    [rectangle(center, width, 0, end)],
    "landing",
    report,
  );
  if (region === null) return null;
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const lowest: number = stops[0]!.height;
  const highest: number = stops[stops.length - 1]!.height;
  // The front wall's outer edges, or in a building the stretch its doors take.
  const { shaft } = plan;
  const [left, right, bottom, top]: [number, number, number, number] =
    shaft === null
      ? [-doors.width / 2, doors.width / 2, lowest, highest + doors.height]
      : [
          shaft.left - wall,
          shaft.right + wall,
          lowest + shaft.bottom - wall,
          highest + shaft.top + wall,
        ];
  const front: IAutoMovieBuiltBoundary = {
    id: "front",
    kind: "wall",
    spaces: [BUILDING_ROOT],
    elements: shaft === null ? [] : ["walls"],
    face: {
      origin: place({ x: 0, y: bottom, z: middle }),
      rotation: frame.rotation,
      thickness: wall,
      outline: rectangle((left + right) / 2, right - left, 0, top - bottom),
    },
  };
  return lowerEnvironmentRecord(
    name,
    frame,
    pieces,
    {
      spaces: stops.map(
        ({ id, height }): IAutoMovieBuiltSpace => ({
          id: nameLiftSpace(id),
          kind: "lift-landing",
          parent: BUILDING_ROOT,
          cells: prismBuildingCells(region, place, height, doors.height),
        }),
      ),
      boundaries: [front],
      openings: stops.map(openAt),
      connectors: [travel()],
      surfaces: stops.flatMap(walkAt),
    },
    report,
  );

  function openAt({ id, height }: ILiftStop): IAutoMovieBuiltOpening {
    const space: string = nameLiftSpace(id);
    const element: string = `${space}/doors`;
    return {
      id: `${space}/opening`,
      kind: "lift-door",
      boundary: front.id,
      fill: element,
      profile: {
        outline: rectangle(0, doors.width, height - bottom, height - bottom + doors.height),
      },
      ...(doors.leaves.length === 0
        ? {}
        : {
            operation: {
              panels: doors.leaves.map(
                (leaf: IBuildingLeaf): IAutoMovieMovablePanel => ({
                  id: leaf.joint,
                  element: `${element}/${leaf.joint}`,
                  width: leaf.width,
                  height: leaf.height,
                  motion: leaf.motion,
                }),
              ),
              states: [...doors.states],
              state: id === rest.stop ? rest.doors : "closed",
              hardware: [{ id: "frame", kind: "frame", element }],
            },
          }),
    };
  }

  function travel(): IAutoMovieBuiltConnector {
    const { leaves, states } = car;
    const stand = (
      { id, height }: ILiftStop,
      state: string,
      panels: readonly IAutoMoviePanelValue[],
    ): IAutoMovieConnectorState => ({
      id: state,
      drive: "still",
      carriages: [
        { carriage: "cab", value: height - lowest, serves: nameLiftSpace(id) },
        ...panels.map(
          ({ panel, value }): IAutoMovieCarriageValue => ({
            carriage: `cab/${panel}`,
            value,
            serves: null,
          }),
        ),
      ],
    });
    return {
      id: "travel",
      kind: "lift",
      from: nameLiftSpace(stops[0]!.id),
      to: nameLiftSpace(stops[stops.length - 1]!.id),
      bidirectional: true,
      route: [lowest, highest].map((y) => place({ x: 0, y, z: 0 })),
      width: way.width,
      clearHeight: way.height,
      elements: ["cab"],
      landings: stops.slice(1, -1).map(({ id, height }) => ({
        space: nameLiftSpace(id),
        at: (height - lowest) / (highest - lowest),
      })),
      operation: {
        carriages: [
          {
            id: "cab",
            element: "cab",
            motion: {
              kind: "prismatic",
              axis: { x: 0, y: 1, z: 0 },
              min: 0,
              max: highest - lowest,
            },
          },
          ...leaves.map(
            ({ joint, motion }): IAutoMovieConnectorCarriage => ({
              id: `cab/${joint}`,
              element: `cab/${joint}`,
              motion,
            }),
          ),
        ],
        states: stops.flatMap((stop): IAutoMovieConnectorState[] => [
          stand(stop, stop.id, states.closed.panels),
          stand(stop, `${stop.id}/open`, states.open.panels),
        ]),
        state: rest.doors === "open" ? `${rest.stop}/open` : rest.stop,
      },
    };
  }

  function walkAt({ id, height }: ILiftStop): IAutoMovieBuiltSurface[] {
    const space: string = nameLiftSpace(id);
    // Without a landing, nothing of the lift carries what lies before the wall.
    const edge: number = landing === undefined ? inner : gap;
    const strips: IAutoMovieBuiltSurface[] = [
      strip("threshold", height + clear.foot, clear.center, clear.width, edge, outer, null),
    ];
    if (landing !== undefined) {
      const { material } = landing.finish;
      strips.push(
        strip(
          "floor",
          height,
          0,
          landing.width,
          outer,
          end,
          material === undefined ? null : MODEL_ACOUSTIC[material],
        ),
      );
    }
    return strips;

    function strip(
      part: string,
      y: number,
      x: number,
      across: number,
      from: number,
      to: number,
      acoustic: AutoMovieAcousticMaterial | null,
    ): IAutoMovieBuiltSurface {
      const polygon: IAutoMovieVector3[] = rectangle(x, across, from, to).map(
        (corner): IAutoMovieVector3 => place({ x: corner.x, y, z: corner.y }),
      );
      return {
        space,
        surface: {
          id: `${name}/${space}/${part}`,
          kind: "floor",
          polygon,
          height: { kind: "constant", value: frame.translation.y + y },
          ...(acoustic === null ? {} : { acoustic }),
        },
      };
    }
  }
}

function rectangle(
  center: number,
  width: number,
  from: number,
  to: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x: center - width / 2, y: from },
    { x: center + width / 2, y: from },
    { x: center + width / 2, y: to },
    { x: center - width / 2, y: to },
  ];
}

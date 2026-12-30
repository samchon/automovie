import type { IAutoMovieEnvironmentBuildingFootprint } from "../../templates/layout/IAutoMovieEnvironmentBuildingFootprint";
import type { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentLevel,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentRoom,
} from "@automovie/interface";

import { BUILDING_FLOOR } from "./BUILDING_FLOOR";
import { demandOpeningFill } from "./demandOpeningFill";
import { shareModels } from "../shareModels";
import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";

/** A building of levels, whose openings are empty or filled by what the caller supplies. */
export function declareEnvironmentBuilding(
  props: AutoMovieEnvironmentLayout.IBuildingProps,
): IAutoMovieEnvironmentBuilding {
  const share = shareModels();
  const levels: IAutoMovieEnvironmentLevel[] = props.levels.map(
    ({ rooms, openings, ...level }): IAutoMovieEnvironmentLevel => ({
      ...level,
      rooms: Object.entries(rooms).map(
        ([room, footprint]): IAutoMovieEnvironmentRoom => ({
          id: room,
          outline: declareOutline(footprint),
        }),
      ),
      openings: (openings ?? []).map(
        (opening): IAutoMovieEnvironmentOpening => ({
          id: opening.id,
          kind: opening.kind,
          wall: {
            from: opening.between.from,
            to: opening.between.to,
            ...(opening.edge === undefined ? {} : { edge: opening.edge }),
          },
          along: { align: "center", offset: opening.offset },
          sill: opening.sill ?? 0,
          fill: opening.fill === undefined
            ? { type: "void", width: opening.width, height: opening.height }
            : demandOpeningFill({ ...opening.fill, model: share(opening.fill.model) }, opening.outline),
          ...(opening.outline === undefined ? {} : { outline: opening.outline }),
        }),
      ),
    }),
  );
  return {
    type: "building",
    levels,
    wallThickness: props.wallThickness,
    slabThickness: props.slabThickness,
    finish: AutoMovieEnvironmentFeature.finish({ color: props.color, stated: props.finish }),
    floor: props.floor ?? BUILDING_FLOOR,
    stairs: props.stairs ?? [],
  };
}

function declareOutline(
  footprint: IAutoMovieEnvironmentBuildingFootprint,
): IAutoMovieEnvironmentRoom["outline"] {
  if (footprint.type === "edges") return { type: "edges", edges: footprint.value.edges };
  if (footprint.type !== "rectangle" && footprint.type !== "polygon") return footprint;
  return footprint.type === "rectangle"
    ? {
        type: "rectangle",
        x: footprint.value.x,
        z: footprint.value.z,
        width: footprint.value.width,
        depth: footprint.value.depth,
      }
    : {
        type: "polygon",
        vertices: footprint.value.vertices,
        ...(footprint.value.holes === undefined
          ? {}
          : { holes: footprint.value.holes }),
      };
}

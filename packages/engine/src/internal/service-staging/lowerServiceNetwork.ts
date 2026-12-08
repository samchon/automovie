import type {
  IAutoMovieLowerServiceNetwork,
  IAutoMovieModel,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectContribution,
} from "@automovie/interface";

import { AutoMovieEngineSweep } from "../../geometry/AutoMovieEngineSweep";
import { validateWetZones } from "../service-drainage/validateWetZones";
import {
  validateServiceNetwork,
} from "../service-network/validateServiceNetwork";
import { DEFAULT_SIDES } from "./DEFAULT_SIDES";
import { across } from "./across";
import { refuse } from "./refuse";
import { section } from "./section";

/** Lower admitted service runs to their staged geometries. */
export function lowerServiceNetwork(
  props: IAutoMovieLowerServiceNetwork.IProps,
): IAutoMovieSubjectContribution {
  const { network, environment }: typeof props = props;
  const sides: number = props.sides ?? DEFAULT_SIDES;
  if (
    sides < 3 ||
    sides > Number.MAX_SAFE_INTEGER ||
    Math.floor(sides) !== sides
  )
    throw new Error(
      `a swept service run needs at least 3 sides, but ${sides} was requested`,
    );
  refuse(network, validateServiceNetwork({ network, environment }));
  refuse(network, validateWetZones({ network, environment }));

  const models: IAutoMovieModel[] = [];
  const set: IAutoMovieStageSetPiece[] = [];
  for (const segment of network.segments) {
    const id: string = `${network.id}/${segment.id}`;
    models.push({
      id,
      name: `service run ${segment.id}`,
      origin: "generated",
      skeleton: null,
      body: null,
      asset: null,
      materials: [],
      parts: [
        {
          id: "run",
          name: null,
          geometry: {
            type: "mesh",
            mesh: AutoMovieEngineSweep.meshSweep({
              sweep: {
                spine: {
                  points: segment.route,
                  normal: across(segment.route),
                },
                stations: [
                  {
                    at: 0,
                    section: {
                      type: "polygon",
                      points: section(segment.radius, sides),
                    },
                  },
                ],
                correspondence: "parameter",
              },
              shading: "smooth",
            }),
          },
          material: null,
          attachedBone: null,
          transform: null,
        },
      ],
    });
    // The swept mesh is already world-space, so the piece states no rotation
    // and no scale at all: an identity written out is a transform a later
    // consumer could compose against, and there is nothing here to compose.
    set.push({ node: id, model: id, position: { x: 0, y: 0, z: 0 } });
  }
  return { models, set };
}

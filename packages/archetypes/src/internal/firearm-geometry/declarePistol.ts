import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { combine } from "../model-laws/combine";
import { HANDGUN_ACTIONS_ESTIMATES } from "../stage-mechanisms/HANDGUN_ACTIONS_ESTIMATES";
import { HANDGUN_NAMES } from "../stage-mechanisms/HANDGUN_NAMES";
import { HANDGUN_RACK } from "../stage-mechanisms/HANDGUN_RACK";
import { declareHandgunHold } from "./declareHandgunHold";

/**
 * A self-loading pistol: the slide over the grip, as long as the pistol and
 * reaching behind the backstrap, with both sights on its top.
 */
export function declarePistol(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHandgun.Dimension>,
  frame: "fullSize" | "compact",
  rounds: number,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHandgun.Affordance,
  AutoMovieArchetypeHandgun.Dimension
> {
  const { length, height, width, sightRadius, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeHandgun.Dimension, number>
    >;
  const { slide } = HANDGUN_ACTIONS_ESTIMATES;
  const steel: string = "#2c2f33";
  const hold = declareHandgunHold(
    dimensions,
    combine([1, height], [-1, slide.height]),
    steel,
  );
  return {
    id,
    name: HANDGUN_NAMES[frame],
    dimensions,
    parts: [
      ...hold.parts,
      {
        id: "slide",
        color: steel,
        shape: { type: "box", width, height: slide.height, depth: length },
      },
    ],
    connections: [
      ...hold.connections,
      {
        parent: {
          part: "grip",
          align: { y: "max", z: "min" },
          offset: { z: -slide.behind },
        },
        child: { part: "slide", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      ...hold.joints,
      {
        id: "slide",
        kind: "slider",
        at: {
          part: "slide",
          align: { z: "min" },
          offset: { z: slide.pinch },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: width,
        travel: HANDGUN_RACK,
        carries: ["slide"],
        rides: null,
      },
    ],
    sites: [
      ...hold.sites,
      {
        id: "sight",
        kind: "surface",
        at: {
          part: "slide",
          align: { y: "max", z: "min" },
          offset: { z: slide.sight },
        },
      },
      {
        id: "frontSight",
        kind: "surface",
        at: {
          part: "slide",
          align: { y: "max", z: "min" },
          offset: { z: combine([1, slide.sight], [1, sightRadius]) },
        },
      },
      {
        // The barrel stays when the slide is drawn back.
        id: "muzzle",
        kind: "surface",
        direction: "along",
        at: {
          part: "slide",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        rides: null,
      },
      {
        id: "magazine",
        kind: "socket",
        at: {
          part: "grip",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
    ],
    physics: {
      mass: combine([1, rounds], [1, mass]),
      material: "composite",
      acoustic: "metal",
    },
  };
}

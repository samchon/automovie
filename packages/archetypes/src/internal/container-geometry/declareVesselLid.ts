import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";

type Dimension = AutoMovieArchetypeCookingPot.Dimension;
type Model = IAutoMovieModelDeclaration<
  AutoMovieArchetypeCookingPot.Affordance,
  Dimension
>;

const STEEL: string = "#c4c7cb";
const BLACK: string = "#2c2f33";

/**
 * A plate on the rim with a lip inside the wall and a knob on a stem, which
 * lifts straight up.
 */
export function declareVesselLid(
  build: AutoMovieArchetypeVessel.ILidBuild,
  wall: number,
): Required<
  Pick<Model, "parts" | "connections" | "joints" | "relations" | "sites">
> {
  const { plate, lip, slack, knob, lift } = build;
  const rim = quantity<Dimension>("height");
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const outer = difference<Dimension>(radius, wall + slack);
  const post = (id: string, across: number, height: number, color: string) =>
    ({
      id,
      shape: { type: "cylinder", radius: across / 2, height },
      color,
    }) as const;
  return {
    parts: [
      {
        id: "lid",
        shape: { type: "cylinder", radius, height: plate },
        color: STEEL,
      },
      {
        id: "lid-lip",
        shape: {
          type: "tube",
          segments: 32,
          stations: [0, lip].map((y) => ({
            y,
            outer,
            inner: difference<Dimension>(outer, plate),
          })),
        },
        color: STEEL,
      },
      post("lid-stem", knob.diameter / 2, knob.stem, BLACK),
      post("lid-knob", knob.diameter, knob.height, BLACK),
    ],
    connections: [
      placeAt<Dimension>("lid", { y: rim }, { y: "min" }),
      placeAt<Dimension>("lid-lip", { y: rim }, { y: "max" }),
      placeAt<Dimension>("lid-stem", { y: sum(rim, plate) }, { y: "min" }),
      placeAt<Dimension>(
        "lid-knob",
        { y: sum(rim, plate + knob.stem) },
        { y: "min" },
      ),
    ],
    relations: [{ type: "apart", things: ["lid", "lid-lip"], from: ["wall"] }],
    joints: [
      {
        id: "lift",
        kind: "slider",
        at: {
          part: null,
          offset: { y: rim },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["lid", "lid-lip", "lid-stem", "lid-knob"],
        rides: null,
        travel: lift,
      },
    ],
    sites: [
      {
        id: "lid",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "lid-knob",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: knob.diameter,
        length: knob.height,
      },
    ],
  };
}

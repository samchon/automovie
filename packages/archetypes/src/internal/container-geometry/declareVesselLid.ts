import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";
import type { IVesselInputs } from "./IVesselInputs";

/**
 * A plate on the rim with a lip inside the wall and a knob on a stem, which
 * lifts straight up.
 *
 * @param rim Where the plate lies, the vessel's rim when absent.
 */
export function declareVesselLid(
  build: IVesselInputs.ILidBuild,
  wall: number,
  colors: Readonly<Record<"lid" | "knob", string>>,
  rim: IAutoMovieModelDeclaration.IBind<number, Dimension> = quantity<Dimension>(
    "height",
  ),
): Required<
  Pick<Model, "parts" | "connections" | "joints" | "relations" | "sites" | "rig">
> {
  const { plate, lip, slack, knob, lift } = build;
  const radius = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const outer = difference<Dimension>(radius, sum<never>(wall, slack));
  const post = (id: string, across: IAutoMovieModelDeclaration.IBind<number, Dimension>, height: number, color: string) =>
    ({
      id,
      shape: { type: "cylinder", radius: scaled<Dimension>(0.5, across), height },
      color,
    }) as const;
  return {
    parts: [
      {
        id: "lid",
        shape: { type: "cylinder", radius, height: plate },
        color: colors.lid,
      },
      {
        id: "lid-lip",
        shape: {
          type: "tube",
          stations: [0, lip].map((y) => ({
            y,
            outer,
            inner: difference<Dimension>(outer, plate),
          })),
        },
        color: colors.lid,
      },
      post("lid-stem", scaled<never>(knob.neck, knob.diameter), knob.stem, colors.knob),
      post("lid-knob", knob.diameter, knob.height, colors.knob),
    ],
    connections: [
      placeAt<Dimension>("lid", { y: rim }, { y: "min" }),
      placeAt<Dimension>("lid-lip", { y: rim }, { y: "max" }),
      placeAt<Dimension>("lid-stem", { y: sum(rim, plate) }, { y: "min" }),
      placeAt<Dimension>(
        "lid-knob",
        { y: sum(rim, sum<never>(plate, knob.stem)) },
        { y: "min" },
      ),
    ],
    relations: [{ type: "apart", things: ["lid", "lid-lip"], from: ["wall"] }],
    joints: [
      {
        id: "lid",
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
        id: "lidGrip",
        symmetry: "round",
        at: {
          part: "lid-knob",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: knob.diameter,
        length: knob.height,
      },
    ],
    rig: {
      coordinates: [
        { coordinate: { of: "lid" }, stiffness: 0, damping: 0, friction: 0 },
      ],
      loose: [{ type: "joints", id: "lidLoose", joints: ["lid"] }],
    },
  };
}
type Dimension = AutoMovieArchetypeCookingPot.Dimension;

type Model = IAutoMovieModelDeclaration<
  AutoMovieArchetypeCookingPot.Affordance,
  Dimension
>;

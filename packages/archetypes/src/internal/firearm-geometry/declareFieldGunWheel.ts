import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { dressModel } from "../detail-forms/dressModel";
import type { IFieldGunSizes } from "./IFieldGunSizes";
import { gunWheelDress } from "./gunWheelDress";

/**
 * A field gun's wheel about its nave, its axis along X: a disc of the tire's
 * width, a nave standing out on both faces and the spokes on its outer face. Of an even
 * number, each pair of opposite spokes is one bar through the nave.
 *
 * @param location Source location inherited from the enclosing gun.
 * @param side `1` when its outer face looks along `+X`, `-1` along `-X`.
 */
export function declareFieldGunWheel(
  location: IAutoMovieCompilerLocation | undefined,
  side: 1 | -1,
  build: AutoMovieArchetypeCannon.IFieldGunBuild,
  sizes: IFieldGunSizes,
  color: string,
  detail: AutoMovieArchetypeCannon.IKindParams<"fieldGun">["detail"],
): IAutoMovieModelDeclaration {
  const { wheelDiameter: wheel } = sizes;
  const { tyre, arm, spokes, wheelMass } = build.carriage;
  const count = {
    name: "spokes", value: spokes, least: 3, most: MOST_COPIES,
    reason: "Three spokes hold a rim round its hub.",
  };
  const times = scaled<never>;
  const spoke = times(build.spoke, tyre);
  const nave = times(0.5, times(tyre, build.naveLength));
  const dress = gunWheelDress(side, build);
  // All the bars belong to one repeat so their common fit includes bar against bar.
  const position: IAutoMovieModelDeclaration.IGroupBody = {
    places: {
      spoke: [{
        part: "disc",
        align: { y: side > 0 ? "max" : "min" },
        axes: "model",
        offset: { x: times(side, spoke) },
        turn: { x: quotient<string>(scaled<string>(360, { dimension: "{bar}" }), { dimension: "spokes" }) },
      }],
    },
  };
  const bars = (paired: boolean): IAutoMovieModelDeclaration.IGroupBody => ({
    parts: [{
      id: "spoke",
      color,
      shape: {
        type: "strut",
        radius: spoke,
        from: { part: null, offset: { y: paired ? times(-0.5, wheel) : 0 } },
        to: { part: null, offset: { y: times(0.5, wheel) } },
      },
    }],
    ...(detail === "high" && { drawings: [{ part: "spoke", form: paired ? dress.pair : dress.single }] }),
    fits: [{ parts: ["nave-out", "spoke"], depth: spoke }],
    repeats: [{ parts: ["spoke"], course: { type: "places", places: [] } }],
    groups: [{ index: "bar", count, ...(paired ? { firstHalf: position } : { each: position }) }],
  });
  return dressModel<string, string>({
    type: "model",
    location,
    id: side === 1 ? "wheel-left" : "wheel-right",
    name: "wheel",
    draw: {
      family: "fieldGunWheel",
      units: { spokes: "" },
      fixed: { spokes },
      limits: { spokes: countLimit(count.least, count.reason, count.most) },
    },
    groups: [{ index: "wheel", count, evenCount: bars(true), oddCount: bars(false) }],
    fits: [{ parts: ["disc", "nave-in", "nave-out"], depth: times(0.5, tyre) }],
    parts: [
      {
        id: "disc",
        color,
        shape: {
          type: "strut",
          radius: times(0.5, wheel),
          from: { part: null, offset: { x: times(-0.5, tyre) } },
          to: { part: null, offset: { x: times(0.5, tyre) } },
        },
      },
      ...(
        [
          { id: "nave-in", x: times(-side, nave) },
          { id: "nave-out", x: times(side, nave) },
        ] as const
      ).map(
        (half): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never> => ({
          id: half.id,
          color,
          shape: {
            type: "strut",
            radius: times(0.5, times(arm, build.nave)),
            from: { part: null },
            to: { part: null, offset: { x: half.x } },
          },
        }),
      ),
    ],
    physics: { mass: wheelMass, material: "composite", acoustic: "metal" },
  }, detail, dress.rows);
}

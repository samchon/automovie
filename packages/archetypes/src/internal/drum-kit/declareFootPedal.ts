import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDrumKit } from "../../models/music/AutoMovieArchetypeDrumKit";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";

/**
 * A foot pedal and its floor frame, toe toward `+Z`: the parts `<id>Plate`, on
 * its hinge at the heel, `<id>Heel` behind the hinge, `<id>RailLeft` and
 * `<id>RailRight` beside the plate and `<id>ToeBar` across them.
 *
 * @param id The pedal's name.
 * @param size Length of the plate and height of its middle.
 * @param at The hinge's place on the floor plan.
 * @param form Its plate and its frame.
 * @param colors The kit's colors.
 * @returns Its parts and their places.
 */
export function declareFootPedal<D extends string>(
  id: string,
  size: Readonly<Record<"length" | "height", Bind<D>>>,
  at: Readonly<Record<"x" | "z", Bind<D>>>,
  form: AutoMovieArchetypeDrumKit.IPedal,
  colors: Readonly<Record<AutoMovieArchetypeDrumKit.Colored, string>>,
): {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, D>[];
} {
  const share = (value: Bind<D>) => scaled(value, size.length);
  const radius = share(scaled(0.5, form.rail));
  const corner = (side: 1 | -1, along: Bind<D>) => ({
    x: sum(at.x, share(scaled(side, scaled(0.5, form.frame)))),
    y: radius,
    z: sum(at.z, share(along)),
  });
  return {
    parts: [
      bevelledBlock(
        `${id}Plate`,
        { x: share(form.plate), y: share(form.thickness), z: size.length },
        share(form.bevel),
        colors.plate,
      ),
      boxPart(
        `${id}Heel`,
        share(sum(form.frame, form.rail)),
        size.height,
        share(form.heel),
        colors.heel,
      ),
      rodPart(
        `${id}RailLeft`,
        radius,
        corner(1, scaled(-1, form.behind)),
        corner(1, form.toe),
        colors.steel,
        false,
      ),
      rodPart(
        `${id}RailRight`,
        radius,
        corner(-1, scaled(-1, form.behind)),
        corner(-1, form.toe),
        colors.steel,
        false,
      ),
      rodPart(
        `${id}ToeBar`,
        radius,
        corner(-1, form.toe),
        corner(1, form.toe),
        colors.steel,
        true,
      ),
    ],
    connections: [
      placeAt(`${id}Plate`, { ...at, y: size.height }, { z: "min" }),
      placeAt(
        `${id}Heel`,
        { x: at.x, z: sum(at.z, share(scaled(-1, form.behind))) },
        { y: "min", z: "max" },
      ),
    ],
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

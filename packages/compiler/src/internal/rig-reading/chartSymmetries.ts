import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieRigJoint,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IOpenRig } from "./IOpenRig";

/**
 * Write the symmetries that a declaration states in the names of its made rig.
 *
 * A declaration names the axes as its own joint does. A joint that became a ball has `x`,
 * `y` and `twist` in place of them, in the order of the product's axes. `y` counts the
 * other way than the middle axis where that one points against `axis × side`, so an offset
 * changes its sign and a factor does not.
 *
 * A name that was made from another one, as `pedal#contact` from `pedal`, changes places
 * with it. A declaration cannot name it.
 */
export function chartSymmetries(
  source: Pick<IModelSource, "joints">,
  rig: IOpenRig,
): IOpenRig {
  if (rig.symmetries === undefined) return rig;
  const products: ReadonlyMap<string, IAutoMovieModelProducts["joints"][number]> = new Map(
    source.joints.map((joint) => [joint.id, joint]),
  );
  const balls: ReadonlySet<string> = new Set(
    (rig.joints ?? []).filter((joint: IAutoMovieRigJoint) => joint.motion.type === "ball").map(
      (joint) => joint.id,
    ),
  );
  const names: ReadonlySet<string> = new Set([
    ...rig.links.map((link) => link.id),
    ...(rig.sites ?? []).map((site) => site.id),
    ...(rig.loose ?? []).map((part) => part.id),
  ]);
  const made: ReadonlyMap<string, readonly string[]> = groupMade();
  return {
    ...rig,
    symmetries: rig.symmetries.map((symmetry): IAutoMovieRigSymmetry => {
      const stated: ReadonlySet<string> = new Set(symmetry.parts.map((part) => part.from));
      return {
        ...symmetry,
        parts: [...symmetry.parts, ...symmetry.parts.flatMap(({ from, to }) => (made.get(from) ?? [])
          .filter((name) => !stated.has(name) && names.has(to + name.slice(from.length)))
          .map((name): IAutoMovieRigSymmetry.IPart => ({ from: name, to: to + name.slice(from.length) })))],
        values: symmetry.values.map(charted),
      };
    }),
  };

  /** Names by each of the names that they were made from, `a#b#c` by `a` and by `a#b`. */
  function groupMade(): ReadonlyMap<string, readonly string[]> {
    const groups: Map<string, string[]> = new Map();
    for (const name of names)
      for (let at: number = name.indexOf("#"); at >= 0; at = name.indexOf("#", at + 1)) {
        const from: string = name.slice(0, at);
        const group: string[] | undefined = groups.get(from);
        if (group === undefined) groups.set(from, [name]);
        else group.push(name);
      }
    return groups;
  }

  function charted(
    value: IAutoMovieRigSymmetry.IValue,
  ): IAutoMovieRigSymmetry.IValue {
    const { of, axis } = value.coordinate;
    const axes: readonly IAutoMovieModelProducts.IAxis[] = products.get(of)?.axes ??
      [];
    const index: number = axes.findIndex((one) => one.channel === axis);
    if (!balls.has(of) || index < 0) return value;
    const [side, middle, twist] = axes as [IAutoMovieModelProducts.IAxis, IAutoMovieModelProducts.IAxis, IAutoMovieModelProducts.IAxis];
    const against: boolean = index === 1 && AutoMovieGeometryVector3.dot(
      middle.direction, AutoMovieGeometryVector3.cross(twist.direction, side.direction),
    ) < 0;
    return {
      ...value,
      coordinate: { of, axis: ["x", "y", "twist"][index]! },
      offset: against ? 0 - value.offset : value.offset,
    };
  }
}

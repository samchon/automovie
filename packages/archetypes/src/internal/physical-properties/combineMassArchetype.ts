import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { MASS_AXES } from "./MASS_AXES";
import type { MassAxis } from "./MassAxis";
import { admitArchetypeMassRecord } from "./admitArchetypeMassRecord";
import { contributionsMass } from "./contributionsMass";
import { finishArchetypeMassRecord } from "./finishArchetypeMassRecord";
import { massArchetypeMassRecord } from "./massArchetypeMassRecord";
import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { sumArchetypeMassArithmetic } from "./sumArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "./vectorMeanArchetypeMassArithmetic";

/**
 * The mass properties of rigid bodies placed together, such as the members of
 * an assembly.
 */
export function combineMassArchetype(bodies: readonly AutoMovieArchetypeMass.IPlaced[]): AutoMovieArchetypeMass.IProperties {
  if (bodies.length === 0)
    throw new Error("Mass properties combine at least one body");
  for (const body of bodies) admitArchetypeMassRecord(body.properties);
  const mass: number = sumArchetypeMassArithmetic(
    bodies.map(
      (body: AutoMovieArchetypeMass.IPlaced): number => body.properties.mass,
    ),
  );
  const centres: IAutoMovieVector3[] = bodies.map(
    (body: AutoMovieArchetypeMass.IPlaced): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        body.placement.translation,
        AutoMovieEngineQuaternion.rotateVector(
          body.placement.rotation,
          body.properties.centerOfMass,
        ),
      ),
  );
  // Finite bodies can still sum past binary64; that total has no representable centre.
  if (Math.abs(mass) === Infinity)
    throw new Error("The combined body mass is not representable");
  massArchetypeMassRecord(mass);
  const centre: IAutoMovieVector3 = vectorMeanArchetypeMassArithmetic(
    centres,
    bodies.map(
      (body: AutoMovieArchetypeMass.IPlaced): number => body.properties.mass,
    ),
  );

  // I = sum of R I_k R^T + m_k (|d|^2 E - d d^T), d from the common centre.
  const keys: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];
  const tensor: Record<keyof AutoMovieArchetypeMass.IInertia, number[]> = contributionsMass();
  bodies.forEach((body: AutoMovieArchetypeMass.IPlaced, k: number): void => {
    const own: AutoMovieArchetypeMass.IInertia = body.properties.inertia;
    const rows: Record<"x" | "y" | "z", Record<"x" | "y" | "z", number>> = {
      x: { x: own.xx, y: own.xy, z: own.xz },
      y: { x: own.xy, y: own.yy, z: own.yz },
      z: { x: own.xz, y: own.yz, z: own.zz },
    };
    function ownTensor(a: MassAxis, b: MassAxis): number {
      return rows[a][b];
    }
    const axes: IAutoMovieVector3[] = keys.map(
      (axis: "x" | "y" | "z"): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(body.placement.rotation, {
          x: axis === "x" ? 1 : 0,
          y: axis === "y" ? 1 : 0,
          z: axis === "z" ? 1 : 0,
        }),
    );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      centres[k]!,
      centre,
    );
    const m: number = body.properties.mass;
    function entry(a: MassAxis, b: MassAxis): number {
      const terms: number[] = [];
      keys.forEach((p: "x" | "y" | "z", i: number): void =>
        keys.forEach((q: "x" | "y" | "z", j: number): void => {
          terms.push(
            productArchetypeMassArithmetic(
              axes[i]![a],
              ownTensor(p, q),
              axes[j]![b],
            ),
          );
        }),
      );
      if (a === b) {
        for (const axis of MASS_AXES)
          if (axis !== a)
            terms.push(productArchetypeMassArithmetic(m, d[axis], d[axis]));
      } else terms.push(productArchetypeMassArithmetic(-m, d[a], d[b]));
      return sumArchetypeMassArithmetic(terms);
    }
    tensor.xx.push(entry("x", "x"));
    tensor.yy.push(entry("y", "y"));
    tensor.zz.push(entry("z", "z"));
    tensor.xy.push(entry("x", "y"));
    tensor.xz.push(entry("x", "z"));
    tensor.yz.push(entry("y", "z"));
  });
  return finishArchetypeMassRecord(mass, centre, tensor);
}

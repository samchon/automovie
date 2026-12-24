import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

/**
 * A pawl that lets a joint go away from its 0 and never back beyond the last
 * tooth it has passed.
 *
 * @param turned The joint.
 * @param most Its greatest value.
 * @param tooth From one tooth to the next. Absent, it is caught everywhere.
 */
export function neverBack<Dimension extends string>(
  turned: string,
  most: IAutoMovieModelDeclaration.IBind<number, Dimension>,
  tooth?: IAutoMovieModelDeclaration.IBind<number, Dimension>,
): IAutoMovieModelDeclaration.INode<IAutoMovieRigCoupling, Dimension> {
  return {
    type: "sum",
    id: `${turned}Pawl`,
    terms: [{ coordinate: { of: turned }, factor: 1 }],
    range: { least: 0, most },
    oneWay: {
      toward: "greater",
      ...(tooth === undefined ? {} : { pitch: tooth }),
    },
  };
}

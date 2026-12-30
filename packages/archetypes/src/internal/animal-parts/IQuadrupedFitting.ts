import type { IAutoMovieRigCoupling } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IBoneTree } from "../part-templates/IBoneTree";

/** What a four-legged animal bears beside its own bars, such as antlers or a saddle. */
export interface IQuadrupedFitting {
  /** True when the fitting cannot be mapped onto itself by exchanging sides. */
  readonly asymmetric?: boolean;

  /** What lies fast on a bone, in that bone's own coordinates. */
  readonly on?: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeQuadrupedBody.Bone,
        Pick<IBoneTree.IBone, "solids" | "solidGroups" | "ports" | "sites" | "mounts">
      >
    >
  >;

  /** What moves on a bone, each after the one that carries it. */
  readonly bones?: IBoneTree["bones"];

  readonly couplings?: readonly IAutoMovieRigCoupling[];
}

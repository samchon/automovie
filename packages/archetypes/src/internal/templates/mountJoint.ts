import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import type { IAutoMovieArchetypeMounted } from "../../templates/mechanisms/IAutoMovieArchetypeMounted";

/** The joint, control, coupling and lock alternatives of one mounted moving slot. */
interface IMountedJoint {
  readonly id: string;
  readonly from: IAutoMoviePartRef;
  readonly to: IAutoMoviePartRef;
  readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  readonly follows?: IAutoMovieArchetypeMounted.IRatio | IAutoMovieArchetypeMounted.IStroke;
  readonly locks?: { readonly axis: string; readonly moving: string; readonly fixed: string };
}

/** What one mounted moving slot contributes to an assembly. */
interface IMountedJointParts {
  readonly joint: IAutoMoviePartAxis;
  readonly control: IAutoMoviePartAssembly.Control;
  readonly coupling?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>;
  readonly fixed?: IAutoMoviePartFixed;
  readonly when?: {
    readonly moving: { readonly axis: string; readonly option: string };
    readonly fixed: { readonly axis: string; readonly option: string };
  };
}

/** Write a joint's drive, coupling and lock from one mounted slot. */
export function mountJoint(input: IMountedJoint): IMountedJointParts {
  const coupling = input.follows === undefined
    ? undefined
    : couplingOf(input.id, input.follows);
  const joint: IAutoMoviePartAxis = {
    ...input.joint,
    from: input.from,
    to: input.to,
    ...(coupling === undefined ? {} : { drive: "follower" as const }),
  };
  return {
    joint,
    control: { joint: input.id },
    ...(coupling === undefined ? {} : { coupling }),
    ...(input.locks === undefined ? {} : {
      fixed: { type: "fixed" as const, from: input.from, to: input.to },
      when: {
        moving: { axis: input.locks.axis, option: input.locks.moving },
        fixed: { axis: input.locks.axis, option: input.locks.fixed },
      },
    }),
  };
}

function couplingOf(
  id: string,
  follows: IAutoMovieArchetypeMounted.IRatio | IAutoMovieArchetypeMounted.IStroke,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  const pair = { id: id + "Follows", leader: follows.leader, follower: id };
  return "ratio" in follows
    ? AutoMovieArchetypeCoupling.follow(pair, follows.ratio, follows.offset)
    : AutoMovieArchetypeCoupling.stroke(pair, follows.stroke === true ? undefined : follows.stroke);
}

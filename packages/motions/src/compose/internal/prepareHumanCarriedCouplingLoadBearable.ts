import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLoad,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanLoad } from "../../perform/internal/HumanLoad";
import type { HumanCarriedCouplingLoadBones } from "../../internal/assisted-transitions/load/HumanCarriedCouplingLoadBones";
import type { IHumanCarriedCouplingLoadStanding } from "../../internal/assisted-transitions/load/IHumanCarriedCouplingLoadStanding";
import { prepareHumanCarriedCouplingLoadStanding } from "../../internal/assisted-transitions/load/prepareHumanCarriedCouplingLoadStanding";

/*
 * The weight a coupled carry puts on its bearers: the bearing contacts' shares
 * of the borne weight, each bearer's load for a layer's lean
 * (`HumanLoad.lean`), the tip that balances a bearer the borne body rides, and
 * the capacity a bearer's moment balance bounds. `HumanCarriedCoupling` states
 * the coupling these read.
 */

/*
 * Refuse a coupling whose borne mass no lean of the bearer balances.
 * Parameter bearer: The bearer's body.
 * Parameter coupling: The coupling.
 * Parameter role: The bearer's role; the coupling's first bearer when absent.
 * Returns: The check on the actual fitted key bones for this bearer and
 * coupling.
 * A `participant` refusal on `mass` with the feasible
 * mass.
 */
export function prepareHumanCarriedCouplingLoadBearable(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string = coupling.bearer,
): (bones: HumanCarriedCouplingLoadBones) => void {
  const load: (
    bones: HumanCarriedCouplingLoadBones,
  ) => IAutoMovieMotionHumanLoad.ILeanProps = prepareHumanCarriedCouplingLoad(
    bearer,
    coupling,
    role,
  );
  return (bones: HumanCarriedCouplingLoadBones): void => {
    const props: IAutoMovieMotionHumanLoad.ILeanProps = load(bones);
    if (HumanLoad.lean(props) !== null) return;
    // The bound is on this bearer's share; the feasible borne mass is that
    // bound over the share.
    const share: number = props.load / coupling.mass;
    const feasible: number =
      (props.mass * props.height) / Math.abs(props.ahead) / share;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "mass",
      value: coupling.mass,
      feasible: { kind: "range", minimum: 0, maximum: feasible, unit: "kg" },
      reason: `a borne mass of ${coupling.mass.toFixed(1)} kg ${Math.abs(props.ahead).toFixed(2)} m from a bearer of ${props.mass.toFixed(1)} kg with its centre ${props.height.toFixed(2)} m high has a moment no lean balances`,
      fix: `carry at most ${feasible.toFixed(1)} kg in this carry, or choose a carry that holds the body closer`,
    });
  };
}

/*
 * The bearer's load for its lean (`HumanCarriedLean.layer`,
 * `HumanLoad.lean`): its own mass and centre height, and the borne mass with
 * its distance ahead of the bearer's centre along the facing.
 * Parameter bearer: The bearer's body.
 * Parameter coupling: The coupling.
 * Parameter role: The bearer's role.
 * Returns: The reader of the load, the share of the borne mass this bearer's
 * contacts carry, from the actual key bones resolved for this bearer and
 * coupling.
 */
function prepareHumanCarriedCouplingLoad(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string,
): (
  bones: HumanCarriedCouplingLoadBones,
) => IAutoMovieMotionHumanLoad.ILeanProps {
  const { at }: ReturnType<typeof prepareHumanCarriedCouplingLoadStanding> =
    prepareHumanCarriedCouplingLoadStanding(bearer, coupling, role);
  return (
    bones: HumanCarriedCouplingLoadBones,
  ): IAutoMovieMotionHumanLoad.ILeanProps => {
    const standing: IHumanCarriedCouplingLoadStanding = at(bones);
    return {
      mass: standing.mass,
      height: standing.own.y,
      load: standing.load,
      ahead: standing.borne.z - standing.own.z,
    };
  };
}

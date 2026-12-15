import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFollowSpanLoads } from "./preparePhysicalDisturbanceFollowSpanLoads";

export function preparePhysicalDisturbanceFollowSpan(
  input: AutoMovieCorePhysicalDisturbanceFollow.ISpanInput,
): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
  const { omega, mass, gravity, floor } = input.input;
  const { y: height } = input.input.center;
  const { pieces } = input;
  // The first piece that ends after a time.
  const ending: (t: number) => number =
    prepareFirstAfter(
      pieces.length,
      (index: number): number => pieces[index]!.end,
    );
  const bones: string[] = input.input.feet.map(
    (
      foot: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
    ): string => foot.bone,
  );
  const loadsAt = preparePhysicalDisturbanceFollowSpanLoads(input);
  return {
    branches: input.branches,
    ...(input.footstep ? { footstep: input.footstep } : {}),
    end: input.end,
    sample: (
      t: number,
    ): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample => {
      const piece: AutoMovieCorePhysicalDisturbanceFollow.IPreparedPiece | undefined =
        pieces[ending(t)] ?? pieces[pieces.length - 1];
      if (piece === undefined) throw new Error("A span has no piece.");
      const at: number = Math.max(piece.start, t);
      const xi: AutoMovieCorePhysicalIcpPlannerTools.IState = piece.capture(at);
      const c: AutoMovieCorePhysicalIcpPlannerTools.IFloor = piece.center(at);
      const cmp: AutoMovieCorePhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(xi.position, xi.velocity, -1 / omega);
      const feet: AutoMovieCorePhysicalIcpPlannerTools.IFloor[] =
        input.feet.map((foot): AutoMovieCorePhysicalIcpPlannerTools.IFloor => foot(t));

      return {
        phase: piece.phase,
        saturated: piece.saturated,
        capture: xi.position,
        captureVelocity: xi.velocity,
        pivot: cmp,
        center: { x: c.x, y: height, z: c.z },
        centerVelocity: {
          x: omega * (xi.position.x - c.x),
          y: 0,
          z: omega * (xi.position.z - c.z),
        },
        feet: Object.fromEntries(
          feet.map((p, place: number): [string, IAutoMovieVector3] => [
            bones[place]!,
            { x: p.x, y: floor, z: p.z },
          ]),
        ),
        reaction: {
          point: { x: cmp.x, y: floor, z: cmp.z },
          force: {
            x: mass * omega * omega * (c.x - cmp.x),
            y: mass * gravity,
            z: mass * omega * omega * (c.z - cmp.z),
          },
        },
        loads: loadsAt(t, cmp),
      };
    },
  };
}

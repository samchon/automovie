import type {
  IAutoMoviePopulationPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareRotateFormationLocalOffset } from "./prepareRotateFormationLocalOffset";

/** Carry points between the frame of a population and the frame about it. */
export function preparePopulationFrame({
  anchor,
  facingDeg,
}: Pick<IAutoMoviePopulationPlacement, "anchor" | "facingDeg">): {
  world: (point: IAutoMovieVector3) => IAutoMovieVector3;
  local: (point: { x: number; z: number }) => IAutoMovieVector3;
} {
  // Route readers need the inverse. Ordinary grid and block readers only
  // need the forward turn.
  let turn: ReturnType<typeof prepareRotateFormationLocalOffset> | undefined;
  let back: ReturnType<typeof prepareRotateFormationLocalOffset> | undefined;
  const { x: ax, y: ay, z: az } = anchor;
  return {
    world: (point): IAutoMovieVector3 => {
      turn ??= prepareRotateFormationLocalOffset(facingDeg);
      const { x, y, z }: IAutoMovieVector3 = turn(point);
      return { x: ax + x, y: ay + y, z: az + z };
    },
    // A plan alone: it lies at the height of the anchor.
    local: ({ x, z }): IAutoMovieVector3 => {
      back ??= prepareRotateFormationLocalOffset(-facingDeg);
      return back({ x: x - ax, y: 0, z: z - az });
    },
  };
}

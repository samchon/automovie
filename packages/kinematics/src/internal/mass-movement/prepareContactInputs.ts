import { declaredBody } from "../least-work/declaredBody";
import { firstLaid } from "../least-work/firstLaid";
import { findPieces } from "../pose-joining/findPieces";
import type { IMovementSource } from "./IMovementSource";
import { prepareCarriers } from "./prepareCarriers";
import { prepareSurfaceShapes } from "./prepareSurfaceShapes";
import { prepareRestingValues } from "./prepareRestingValues";

/** Inputs that stay identical for all phase readers of one movement and schedule. */
export function prepareContactInputs(
  { staging, schedule, pieces }: Pick<IMovementSource, "staging" | "schedule" | "pieces">,
) {
  let lookup: ReturnType<typeof findPieces.prepare> | undefined;
  let data: IMovementSource["staging"] | undefined;
  let resting: ReturnType<typeof prepareRestingValues> | undefined;
  let firstOf: ReturnType<typeof firstLaid> | undefined;
  const rest: NonNullable<IMovementSource["resting"]> = (statement, findings) =>
    (resting ??= prepareRestingValues({ staging, schedule, pieces }))(statement, findings);
  return {
    lookup: () => {
      lookup ??= findPieces.prepare(pieces);
      return lookup;
    },
    declared: () => {
      data ??= { ...staging, bodies: staging.bodies.map(declaredBody) };
      return data;
    },
    firstOf: (body: number) => (firstOf ??= firstLaid(pieces))(body),
    carriersAt: prepareCarriers({ staging, schedule }),
    resting: rest,
    surfaces: prepareSurfaceShapes(),
  };
}

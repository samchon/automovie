import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { PHYSICS_FORM } from "./PHYSICS_FORM";

/** Precompute a simulation archive from an authored production module. */
export const PHYSICS_COMMAND: IHostCommand = {
  name: "physics",
  summary: "Precompute a simulation's playback archive from an input module.",
  forms: [PHYSICS_FORM],
  options: [],
  async run({ root, args }: IHostCommandContext): Promise<number> {
    const { runPhysicsCommand } = await import("./runPhysicsCommand");
    const result: AutoMovieHostPhysics.IResult = await runPhysicsCommand(root, args);
    for (const warning of result.warnings ?? [])
      console.error(JSON.stringify(warning));
    if (result.success) {
      console.log(result.value);
      return 0;
    }
    const { value } = result;
    // Written, though not all is as declared.
    if (typeof value === "string") console.log(value);
    const isUnwritten: boolean = value !== null && typeof value !== "string" && "motion" in value;
    console.error(
      JSON.stringify(
        {
          errors: result.errors,
          ...(result.errors.some(
            (error: AutoMovieHostPhysics.IFinding): boolean =>
              (isUnwritten || error.domain === "physical-playback") && error.kind === "budget",
          )
            ? {
                budget: {
                  allowedBytes: Number(args[2] ?? MEMORY_BUDGET_BYTES),
                  raise: `Give more bytes as the last argument: automovie ${PHYSICS_FORM}`,
                },
              }
            : {}),
          completed:
            value === null || typeof value === "string"
              ? null
              : "motion" in value
                ? value.motion.interval
                : { end: value.end, rate: value.rate, frames: value.frames.length },
        },
        null,
        2,
      ),
    );
    return 1;
  },
};

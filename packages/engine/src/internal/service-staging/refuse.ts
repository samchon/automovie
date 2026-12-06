import type {
  IAutoMovieConstraintViolation,
  IAutoMovieServiceNetwork,
  IAutoMovieValidation,
} from "@automovie/interface";

export function refuse(
  network: IAutoMovieServiceNetwork,
  validation: IAutoMovieValidation,
): void {
  if (validation.success === true) return;
  const first: IAutoMovieConstraintViolation = validation.violations[0]!;
  throw new Error(
    `service network "${network.id}" is invalid at ${first.path}: ${first.expected}`,
  );
}

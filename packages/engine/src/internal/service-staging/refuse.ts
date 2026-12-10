import type {
  IAutoMovieConstraintViolation,
  IAutoMovieServiceNetwork,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

export function refuse(
  network: IAutoMovieServiceNetwork,
  validation: IAutoMovieConstraintValidation,
): void {
  if (validation.success === true) return;
  const first: IAutoMovieConstraintViolation = validation.violations[0]!;
  throw new Error(
    `service network "${network.id}" is invalid at ${first.path}: ${first.expected}`,
  );
}

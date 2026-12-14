/**
 * The body of a declared kernel that has none yet.
 */
export function pendingKernel(
  name: string,
  inputs: readonly unknown[],
): never {
  throw new Error(
    `${name} is not implemented; it was given ${inputs.length} inputs`,
  );
}

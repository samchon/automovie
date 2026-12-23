import validate from "validate-npm-package-name";

/**
 * Return a name npm accepts for a new package.
 *
 * @throws With npm's own reasons when it does not.
 */
export function assertPackageName(name: string): string {
  const result: ReturnType<typeof validate> = validate(name);
  if (result.validForNewPackages) return name;
  throw new Error(
    `npm refuses the package name ${JSON.stringify(name)}: ${[
      ...(result.errors ?? []),
      ...(result.warnings ?? []),
    ].join("; ")}. Pass another one with --name.`,
  );
}

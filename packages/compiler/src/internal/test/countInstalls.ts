import type { IServices } from "../session";

/** The same families, with the number of times that each was installed. */
export function countInstalls(services: IServices): {
  readonly services: IServices;

  /** Names of the installed families, one for each time. */
  readonly installed: readonly string[];
} {
  const installed: string[] = [];
  return {
    installed,
    services: Object.fromEntries(
      Object.entries(services).map(([name, install]) => [
        name,
        (...host: Parameters<typeof install>): unknown => {
          installed.push(name);
          return (install as (...host: unknown[]) => unknown)(...host);
        },
      ]),
    ) as unknown as IServices,
  };
}

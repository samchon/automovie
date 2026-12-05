import { splitPageHostOptions } from "../page/splitPageHostOptions";
import type { AutoMovieCliInspectTypes } from "../../inspect/AutoMovieCliInspectTypes";
import { AutoMovieCliInspect } from "../../inspect/AutoMovieCliInspect";

/** Admit Inspector host options and retain the request arguments. */
export function readInspectHostOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieCliInspectTypes.HostOptions {
  const { taken, request }: ReturnType<typeof splitPageHostOptions> =
    splitPageHostOptions(values, AutoMovieCliInspect.OPTIONS, "Inspect");

  const module: string | undefined = taken.get("module");
  if (module === undefined)
    throw new Error(
      "Inspect needs --module <subject module>, the module whose subjects the page offers",
    );
  const text: string | undefined = taken.get("port");
  const port: number | null = text === undefined ? null : Number(text);
  if (
    port !== null &&
    (!Number.isSafeInteger(port) || port < 1 || port > PORTS)
  )
    throw new Error(
      `Inspect --port "${text}" is not a whole number from 1 to ${PORTS}`,
    );
  return { module, port, props: taken.get("props") ?? null, request };
}

/**
 * Highest TCP port.
 */
const PORTS: number = 65_535;

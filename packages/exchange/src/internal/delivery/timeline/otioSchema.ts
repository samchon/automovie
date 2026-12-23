import { OTIO_SCHEMAS } from "./OTIO_SCHEMAS";

/** Name a schema at the newest version that the writer knows. */
export function otioSchema(name: string): string {
  return `${name}.${OTIO_SCHEMAS[name]![0]!.version}`;
}

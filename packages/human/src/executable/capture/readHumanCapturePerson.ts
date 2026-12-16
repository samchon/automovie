import { HUMAN_CAPTURE_PEOPLE } from "./HUMAN_CAPTURE_PEOPLE";

/** Resolve the registered figure before reading any construction inputs. */
export function readHumanCapturePerson(
  name: string,
): (typeof HUMAN_CAPTURE_PEOPLE)[string] {
  if (!Object.hasOwn(HUMAN_CAPTURE_PEOPLE, name))
    throw new Error(
      `Human defines no person "${name}"; it defines ${Object.keys(HUMAN_CAPTURE_PEOPLE).join(", ")}`,
    );
  return HUMAN_CAPTURE_PEOPLE[name]!;
}

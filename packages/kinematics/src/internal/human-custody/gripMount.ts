import type { IBodyMount } from "../body-solve/IBodyMount";
import { gripFreedom } from "./gripFreedom";
import type { IGripWindow } from "./IGripWindow";

/** What carries a place on a prop that a hand holds. */
export function gripMount(performer: string, prop: string, grip: IGripWindow): IBodyMount {
  return { performer, bone: `${grip.side}Hand`, grip: gripFreedom(performer, prop, grip, 1) };
}

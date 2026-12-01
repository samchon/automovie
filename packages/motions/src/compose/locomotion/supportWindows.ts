import type {
  IAutoMovieEntry,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { supportContactId } from "./supportContact";
import { supportContactWindow } from "./supportContact";

/*
 * Windows on the target's actual support frame.
 * Parameter context: The sequence's subject and shared on target.
 * Parameter keys: The solved instants.
 * Parameter duration: The sequence's seconds.
 * Parameter observe: Optional reader of a window and the exact authored target that
 * opens it.
 * Parameter socket: The sole socket each floor foot holds through its window,
 * declared on it (`IAutoMovieMotionHumanContactWindow.socket`).
 * Returns: Contact windows.
 */
export function supportWindows(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
    ContextField
  >,
  keys: readonly ISupportWindowsKey[],
  duration: number,
  observe?: SupportWindowsObserve,
  socket?: (contact: IAutoMovieMotionHumanSupport.IContact) => "heel" | "ball" | undefined,
): IAutoMovieMotionHumanContactWindow[] {
  // An interval carries exactly the contacts common to its two solved keys.
  // A newly placed contact starts on the arriving key. A lifted contact
  // ends on the departing key, before the limb begins to travel. The
  // ordered keys supply these boundaries independently of event labels.
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  const open: IAutoMovieEntry<string, IAutoMovieMotionHumanContactWindow>[] = [];
  for (const key of keys) {
    const share: number = key.seconds / duration;
    const held: string[] = [];
    for (const contact of key.contacts) {
      const id: string = supportContactId(contact);
      if (!held.includes(id)) held.push(id);
      const existing: IAutoMovieMotionHumanContactWindow | undefined =
        open.find((entry: IAutoMovieEntry<string, IAutoMovieMotionHumanContactWindow>): boolean => entry.key === id)?.value;
      if (existing !== undefined) {
        existing.to = share;
        continue;
      }
      const identity: Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support"> | undefined =
        supportWindowsBearing(context, contact);
      if (identity === undefined) continue;
      const holds: "heel" | "ball" | undefined = socket?.(contact);
      const window: IAutoMovieMotionHumanContactWindow = {
        ...identity,
        from: share,
        to: share,
        ...(holds === undefined ? {} : { socket: holds }),
      };
      contacts.push(window);
      {
const at: number = open.findIndex((entry: IAutoMovieEntry<string, IAutoMovieMotionHumanContactWindow>): boolean => entry.key === id);
const next: IAutoMovieEntry<string, IAutoMovieMotionHumanContactWindow> = { key: id, value: window };
if (at < 0) open.push(next);
else open[at] = next;
}
      observe?.(window, contact);
    }
    for (const id of open.map((entry: IAutoMovieEntry<string, IAutoMovieMotionHumanContactWindow>): string => entry.key)) if (!held.includes(id)) {
const at: number = open.findIndex((entry: IAutoMovieEntry<string, IAutoMovieMotionHumanContactWindow>): boolean => entry.key === id);
if (at >= 0) open.splice(at, 1);
}
  }
  return contacts;
}
/*
 * A support sequence's declared windows, including the frame each target
 * belongs to. The contact identity keeps separate placements and targets.
 */

/*
 * A solved instant of the support sequence.
 */
export interface ISupportWindowsKey {
  /*
   * Seconds since the sequence began.
   */
  seconds: number;
  /*
   * Contacts bearing at the solved instant.
   */
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[];
}

/*
 * A reader told of each window as it opens, with the authored contact that
 * opened it.
 */
export type SupportWindowsObserve = (
  window: IAutoMovieMotionHumanContactWindow,
  contact: IAutoMovieMotionHumanSupport.IContact,
) => void;

/*
 * Only the subject and target parameters identify a support frame.
 */
type ContextField = "subject" | "params";

/*
 * Describe how and where a stance contact bears.
 */
export function supportWindowsBearing(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
    ContextField
  >,
  contact: IAutoMovieMotionHumanSupport.IContact,
): Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support"> | undefined {
  const name: string = supportContactWindow(contact.part);
  const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
    HumanContactWindow.PARTS.find(
      (candidate: IAutoMovieMotionHumanContactWindow["part"]): boolean =>
        candidate === name,
    );
  if (part === undefined) return undefined;
  const target: IAutoMovieMotionTarget | undefined =
    contact.target === "on" ? context.params.on : contact.target;
  const support: IAutoMovieMotionHumanContactWindow.ISupport =
    target?.kind === "prop"
      ? { kind: "prop", subject: target.subject, point: target.point }
      : target?.kind === "person"
        ? { kind: "person", subject: target.subject, region: target.region }
        : target?.kind === "self"
          ? {
              kind: "person",
              subject: context.subject,
              region: target.region,
            }
          : { kind: "ground" };
  return {
    part,
    kind:
      contact.kind === "grip"
        ? "grip"
        : part === "seat"
          ? "seat"
          : part === "back"
            ? "lie"
            : part === "head" || part === "chest"
              ? "bear"
              : "plant",
    support,
  };
}

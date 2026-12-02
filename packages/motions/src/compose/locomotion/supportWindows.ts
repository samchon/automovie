import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import type { ISupportContactPlaced } from "./supportContact";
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
  socket?: (contact: ISupportContactPlaced) => "heel" | "ball" | undefined,
): IAutoMovieMotionHumanContactWindow[] {
  // An interval carries exactly the contacts common to its two solved keys.
  // A newly placed contact starts on the arriving key. A lifted contact
  // ends on the departing key, before the limb begins to travel. The
  // ordered keys supply these boundaries independently of event labels.
  const bearing: ReturnType<typeof prepareSupportWindowsBearing> =
    prepareSupportWindowsBearing(context);
  const opened: IOpened[] = [];
  // The place among `opened` of each contact the key before bears on, by its
  // identity.
  let open: readonly (number | undefined)[] = [];
  for (const key of keys) {
    const ratio: number = key.time / duration;
    const held: (number | undefined)[] = [];
    for (const contact of key.contacts) {
      const { identity } = contact;
      const existing: number | undefined = held[identity] ?? open[identity];
      if (existing !== undefined) {
        opened[existing] = { ...opened[existing]!, end: ratio };
        held[identity] = existing;
        continue;
      }
      const borne: ReturnType<typeof bearing> = bearing(contact);
      if (borne === undefined) continue;
      held[identity] = opened.length;
      opened.push({ contact, borne, start: ratio, end: ratio });
    }
    open = held;
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = opened.map(
    ({
      contact,
      borne,
      start,
      end,
    }: IOpened): IAutoMovieMotionHumanContactWindow => {
      const holds: "heel" | "ball" | undefined = socket?.(contact);
      return {
        ...borne,
        start: start,
        end: end,
        ...(holds === undefined ? {} : { socket: holds }),
      };
    },
  );
  if (observe !== undefined)
    contacts.forEach(
      (window: IAutoMovieMotionHumanContactWindow, i: number): void =>
        observe(window, opened[i]!.contact),
    );
  return contacts;
}

/*
 * A window the keys have opened: its contact, how it bears and its ratios of
 * the sequence.
 */
interface IOpened {
  contact: ISupportContactPlaced;
  borne: Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support">;
  start: number;
  end: number;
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
  time: number;
  /*
   * Contacts bearing at the solved instant.
   */
  contacts: readonly ISupportContactPlaced[];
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
export function prepareSupportWindowsBearing(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
    ContextField
  >,
): (
  contact: IAutoMovieMotionHumanSupport.IContact,
) =>
  | Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support">
  | undefined {
  const { on } = context.params;
  const { subject } = context;
  return (contact) => {
    const name: string = supportContactWindow(contact.part);
    const part: IAutoMovieMotionHumanContactWindow["part"] | undefined =
      HumanContactWindow.PARTS.find(
        (candidate: IAutoMovieMotionHumanContactWindow["part"]): boolean =>
          candidate === name,
      );
    if (part === undefined) return undefined;
    const target: IAutoMovieMotionTarget | undefined =
      contact.target === "on" ? on : contact.target;
    const support: IAutoMovieMotionHumanContactWindow.ISupport =
      target?.kind === "prop"
        ? { kind: "prop", subject: target.subject, point: target.point }
        : target?.kind === "person"
          ? { kind: "person", subject: target.subject, region: target.region }
          : target?.kind === "self"
            ? { kind: "person", subject, region: target.region }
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
  };
}

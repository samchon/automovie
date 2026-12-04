import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "./ISupportContactPlaced";
import type { ISupportWindowsKey } from "../../internal/support-contacts/ISupportWindowsKey";
import type { SupportWindowsContextField as ContextField } from "../../internal/support-contacts/SupportWindowsContextField";
import type { SupportWindowsObserve } from "../../internal/support-contacts/SupportWindowsObserve";
import { prepareSupportWindowsBearing } from "../../internal/support-contacts/prepareSupportWindowsBearing";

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
      const holds: "heel" | "ball" | undefined =
        contact.socket ?? socket?.(contact);
      const window: IAutoMovieMotionHumanContactWindow = {
        ...borne,
        start: start,
        end: end,
        ...(holds === undefined ? {} : { socket: holds }),
      };
      observe?.(window, contact);
      return window;
    },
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

import type { AutoMovieCorePhysicalSupportSpanContacts } from "../../physics/contact/AutoMovieCorePhysicalSupportSpanContacts";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";
import { meanPhysicalSupportSpanContacts } from "./meanPhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsSplit } from "./preparePhysicalSupportSpanContactsSplit";

export function preparePhysicalSupportSpanContactsLoads(
  contacts: readonly AutoMovieCorePhysicalSupportSpanContacts.IContact[],
): (
  pivot: AutoMovieCorePhysicalSupportSpanContacts.ILoadsPivot,
) => AutoMovieCorePhysicalSupportSpanContacts.ILoad[] {
  const split: (pivot: IPhysicalSupportSpanContactsSplitPivot) => number[] = preparePhysicalSupportSpanContactsSplit(
    contacts.map(meanPhysicalSupportSpanContacts),
  );
  return (
    pivot: AutoMovieCorePhysicalSupportSpanContacts.ILoadsPivot,
  ): AutoMovieCorePhysicalSupportSpanContacts.ILoad[] => {
    const shares: number[] = split(pivot);
    return contacts.map(
      (
        contact: AutoMovieCorePhysicalSupportSpanContacts.IContact,
        i: number,
      ): AutoMovieCorePhysicalSupportSpanContacts.ILoad => ({
        bone: contact.bone,
        share: shares[i]!,
      }),
    );
  };
}

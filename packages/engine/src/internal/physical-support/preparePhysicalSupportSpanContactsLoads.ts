import type { AutoMovieEnginePhysicalSupportSpanContacts } from "../../physics/AutoMovieEnginePhysicalSupportSpanContacts";
import type { IPhysicalSupportSpanContactsSplitPivot } from "./IPhysicalSupportSpanContactsSplitPivot";
import { meanPhysicalSupportSpanContacts } from "./meanPhysicalSupportSpanContacts";
import { preparePhysicalSupportSpanContactsSplit } from "./preparePhysicalSupportSpanContactsSplit";

export function preparePhysicalSupportSpanContactsLoads(
  contacts: readonly AutoMovieEnginePhysicalSupportSpanContacts.IContact[],
): (pivot: AutoMovieEnginePhysicalSupportSpanContacts.ILoadsPivot) => AutoMovieEnginePhysicalSupportSpanContacts.ILoad[] {
  const split: (pivot: IPhysicalSupportSpanContactsSplitPivot) => number[] = preparePhysicalSupportSpanContactsSplit(
    contacts.map(meanPhysicalSupportSpanContacts),
  );
  return (pivot: AutoMovieEnginePhysicalSupportSpanContacts.ILoadsPivot): AutoMovieEnginePhysicalSupportSpanContacts.ILoad[] => {
    const shares: number[] = split(pivot);
    return contacts.map(
      (contact: AutoMovieEnginePhysicalSupportSpanContacts.IContact, i: number): AutoMovieEnginePhysicalSupportSpanContacts.ILoad => ({
        bone: contact.bone,
        share: shares[i]!,
      }),
    );
  };
}

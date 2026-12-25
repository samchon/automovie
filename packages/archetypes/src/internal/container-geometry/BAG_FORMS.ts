import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/** A closed bag carried by one handle on its top. */
const PLAIN = {
  acoustic: "soft",
  handle: "clearance",
  shoulderStrap: false,
  backStraps: false,
  telescope: false,
} as const;

/** The parts of each bag that has a name. */
export const BAG_FORMS: Readonly<
  Record<AutoMovieArchetypeBag.Kind, AutoMovieArchetypeBag.IForm>
> = {
  tote: {
    ...PLAIN,
    name: "tote",
    opening: "open",
    handle: "drop",
    shoulderStrap: true,
  },
  backpack: { ...PLAIN, name: "backpack", opening: "front", backStraps: true },
  suitcase: {
    ...PLAIN,
    name: "suitcase",
    acoustic: "plastic",
    opening: "front",
    telescope: true,
  },
  briefcase: { ...PLAIN, name: "briefcase", opening: "front" },
  toolbox: { ...PLAIN, name: "toolbox", acoustic: "metal", opening: "top" },
  handbag: { ...PLAIN, name: "handbag", opening: "top", handle: "drop" },
  duffel: { ...PLAIN, name: "duffel", opening: "top" },
};

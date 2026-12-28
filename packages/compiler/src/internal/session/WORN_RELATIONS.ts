import type { IWornRelations } from "../rig-reading/IWornRelations";

/** Default declaration relation fields for figure covers and worn attachments. */
export const WORN_RELATIONS: IWornRelations = Object.freeze({
  coverField: Object.freeze({ skin: "human" }),
  wearerField: Object.freeze({ dressing: "wearer" }),
});

import type { IHumanAction } from "../human-action/IHumanAction";

export type IWearRequest = Extract<IHumanAction.Part, { type: "custodyPlace" | "gripOn" }>;

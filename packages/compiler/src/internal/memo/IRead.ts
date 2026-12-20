import type { IObservation } from "../inputs";

export type IRead = IObservation | Readonly<{ type: "query"; id: string }>;

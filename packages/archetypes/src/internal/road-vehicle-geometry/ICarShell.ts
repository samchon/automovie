import type { ICarBodyLayout } from "./ICarBodyLayout";

/** Car-local planes in metres, independent of the driver and moving parts. */
export type ICarShell = Readonly<Pick<ICarBodyLayout,
  "half" | "front" | "rear" | "floor" | "door" | "pillar" | "back" | "belt"
>>;

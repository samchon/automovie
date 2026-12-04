import type { IMap } from "./IMap";

export const identity: IMap = Object.assign((s: number): number => s, {
  jet: (s: number): [number, number, number] => [s, 1, 0],
});

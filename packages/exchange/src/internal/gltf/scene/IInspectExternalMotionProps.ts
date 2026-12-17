import type { IAccessorSource } from "../accessor/IAccessorSource";

/** External animation container and resident data available for inspection. */
export interface IInspectExternalMotionProps {
  path: string;
  byteLength: number;
  animations: unknown[];
  nodes: unknown[];
  parentByIndex: readonly (number | undefined)[];
  source: IAccessorSource;
}

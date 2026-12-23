import type { IPageArchiveServer } from "./IPageArchiveServer";

/** Vite hooks used by the production's installed Vite. */
export interface IPageArchivePlugin {
  name: string;
  /** Stop new requests, interrupt the child and drain staged publications. */
  close(): Promise<void>;
  configureServer(server: IPageArchiveServer): void;
  configurePreviewServer(server: IPageArchiveServer): void;
}

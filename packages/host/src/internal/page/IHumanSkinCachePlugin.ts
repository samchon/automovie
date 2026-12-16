import type { IHumanSkinCacheServer } from "./IHumanSkinCacheServer";

/** Vite hooks used by the production's installed Vite. */
export interface IHumanSkinCachePlugin {
  name: string;
  /** Stop new requests, interrupt the child and drain staged publications. */
  close(): Promise<void>;
  configureServer(server: IHumanSkinCacheServer): void;
  configurePreviewServer(server: IHumanSkinCacheServer): void;
}

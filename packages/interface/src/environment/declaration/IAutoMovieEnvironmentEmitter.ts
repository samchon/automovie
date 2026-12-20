import type { IAutoMovieLight } from "../../scene/IAutoMovieLight";

/** A light in the placement frame. The entry supplies its id and transform. */
export interface IAutoMovieEnvironmentEmitter {
  readonly type: "light";
  readonly light: IAutoMovieEnvironmentEmitter.IEmission<IAutoMovieLight>;
  /** Omit for a source without a visible body. The compiler binds the socket. */
  readonly practical?: IAutoMovieEnvironmentEmitter.ISocket;
}

export namespace IAutoMovieEnvironmentEmitter {
  /** Preserve the distinct area, spot, point and directional properties. */
  export type IEmission<Light extends IAutoMovieLight> =
    Light extends IAutoMovieLight ? Omit<Light, "id" | "transform"> : never;

  export interface ISocket {
    readonly entryId: string;
    readonly partId: string;
    readonly materialId: string;
    readonly affordanceId: string;
  }
}

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Hold the body's mobility and notify its world when that membership changes. */
export class XpbdBodyMobility {
  public dynamic: boolean;

  public changed: (() => void) | undefined;

  public constructor(dynamic: boolean) {
    this.dynamic = dynamic;
  }

  public set(body: AutoMovieEngineXpbdBody, dynamic: boolean): void {
    if (this.dynamic === dynamic) return;
    this.dynamic = dynamic;
    this.changed?.call(body);
  }
}

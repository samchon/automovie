/** Capture page services required to load a host-prepared skin archive. */
export interface IHumanCaptureSkinHost {
  readonly location?: Pick<Location, "hostname">;
  readonly console: Pick<Console, "info">;
  fetch(input: string, init?: RequestInit): Promise<Response>;
}

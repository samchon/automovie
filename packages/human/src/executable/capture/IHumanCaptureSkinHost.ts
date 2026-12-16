/** Capture page services. An absent location selects direct preparation. */
export interface IHumanCaptureSkinHost {
  readonly location?: Pick<Location, "hostname">;
  readonly console: Pick<Console, "info">;
  fetch(input: string, init?: RequestInit): Promise<Response>;
}

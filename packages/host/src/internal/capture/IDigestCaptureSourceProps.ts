/** What a drawn capture reads besides its plan and revision. */
export interface IDigestCaptureSourceProps {
  /** Read the resolved SDK fingerprint for this capture. */
  sdkIdentity?: () => Promise<string>;

  /** The production's root folder. */
  root: string;

  /** The subject module, relative to `root` or absolute. */
  module: string;

  /** The props JSON file, or null. */
  props: string | null;

  /** The host's backend and Chromium version. */
  backend: string;
}

import { digest } from "../content";

/** Keep the data identity in the archive envelope independent from storage. */
export function skinAddress(identity: string, sdkIdentity: string): string {
  return digest(["human-skin", sdkIdentity, identity]);
}

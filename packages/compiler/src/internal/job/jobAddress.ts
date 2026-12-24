import { digest } from "../content";

/** Address a result by what it is, the SDK that makes it and the digest of its inputs. */
export function jobAddress(
  name: string,
  identity: string,
  sdkIdentity: string,
): string {
  return digest([name, sdkIdentity, identity]);
}

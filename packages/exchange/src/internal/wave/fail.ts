/**
 * Throw the decoder's refusal, `Audio asset "<asset>" [<reason>] <message>`.
 */
export function fail(asset: string, reason: string, message: string): never {
  throw new Error(`Audio asset "${asset}" [${reason}] ${message}`);
}

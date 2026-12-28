/** A frame of a body: its root, or the named link or site. */
export function onBody(body: string, frame?: string) {
  return { type: "body" as const, body, ...(frame === undefined ? {} : { frame }) };
}

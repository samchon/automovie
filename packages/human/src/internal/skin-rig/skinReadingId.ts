/** Id under which a skin reads the clinical angles of a joint that turns otherwise. */
export function skinReadingId(bone: string): string {
  return `${bone}.angles`;
}

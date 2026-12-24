import type { IAgreementRole } from "./IAgreementRole";

/**
 * Find the role on whose own instants this role waits to start. The clock that
 * the roles share cannot open before all of them have started, so such a wait
 * never ends.
 */
export function awaitedRole(
  role: IAgreementRole,
  roles: readonly IAgreementRole[],
): IAgreementRole | undefined {
  const { at } = role.call.action;
  if (at === undefined || typeof at === "number") return undefined;
  const awaited: readonly { readonly performer: string; readonly action: string }[] =
    at.type === "join"
      ? at.after
      : at.type === "instant"
        ? [{ performer: at.performer, action: at.anchor }]
        : [];
  return roles.find(({ call }) => awaited.some(({ performer, action }) =>
    performer === call.performer && action === call.action.id));
}
